import type { GupsClient } from "./client-core";
import type {
  BrowseFolders,
  Command,
  FolderIdentity,
  FolderListing,
  FolderRefusal,
  LocalProjects,
  ProjectCloneControl,
  ProjectCloneList,
  ProjectCloneOutcome,
  ProjectClonePage,
  ProjectCloneWatchEvent,
  WorkspaceCall,
  ProjectDestinationIntent,
  ProjectOnboardingAction,
  ProjectDestinationObservation,
  ProjectOnboardingRequest,
  ProjectRepository,
  RecentProjectFolder,
  Receipt,
} from "./generated/protocol";

type ProjectId = ProjectCloneControl["project"];

export type ProjectOnboardingResult<T> =
  | { type: "ready"; value: T }
  | { type: "refused"; refusal: FolderRefusal };

export async function browseFolders(client: GupsClient, query: BrowseFolders): Promise<ProjectOnboardingResult<FolderListing>> {
  const reply = await client.call({ type: "workspace", call: { type: "browse_folders", query } });
  if (reply.type === "workspace") {
    if (reply.reply.type === "browse_folders") return { type: "ready", value: reply.reply.listing };
    if (reply.reply.type === "project_onboarding_refused") return { type: "refused", refusal: reply.reply.refusal };
  }
  throw new Error("Expected a host folder listing");
}

export async function repositoryIdentity(client: GupsClient, path: string): Promise<ProjectOnboardingResult<FolderIdentity>> {
  const reply = await client.call({ type: "workspace", call: { type: "repository_identity", path } });
  if (reply.type === "workspace") {
    if (reply.reply.type === "repository_identity") return { type: "ready", value: reply.reply.identity };
    if (reply.reply.type === "project_onboarding_refused") return { type: "refused", refusal: reply.reply.refusal };
  }
  throw new Error("Expected a folder identity");
}

export async function managedProjects(client: GupsClient): Promise<LocalProjects> {
  const reply = await client.call({ type: "workspace", call: { type: "local_projects" } });
  if (reply.type !== "workspace" || reply.reply.type !== "local_projects") throw new Error("Expected managed project operations");
  return reply.reply.result;
}

export type ManagedProjectCommand = Extract<Command, {
  type: "create_local_project" | "clone_project" | "cancel_clone" | "check_local_project" | "acknowledge_local_project"
}>;

/** Submit once with a caller-owned ID. Read the receipt by that ID if the reply is lost. */
export async function submitManagedProject(client: GupsClient, id: string, command: ManagedProjectCommand): Promise<Receipt> {
  const reply = await client.call({ type: "submit", command: { id, command } });
  if (reply.type !== "submitted") throw new Error("Expected a managed project receipt");
  return reply.receipt;
}

export async function recentProjectFolders(client: GupsClient, limit?: number): Promise<RecentProjectFolder[]> {
  const reply = await client.call({ type: "workspace", call: { type: "recent_project_folders", ...(limit === undefined ? {} : { limit }) } });
  if (reply.type !== "workspace" || reply.reply.type !== "recent_project_folders") throw new Error("Expected recent project folders");
  return reply.reply.folders;
}

export async function observeProjectDestination(client: GupsClient, path: string, intent: ProjectDestinationIntent | ProjectOnboardingAction["type"], cwd?: string, signal?: AbortSignal): Promise<ProjectOnboardingResult<ProjectDestinationObservation>> {
  const observationIntent = intent === "clone_tracked" ? "clone" : intent === "initialize_git" ? "init" : intent;
  const reply = await client.call({ type: "workspace", call: { type: "observe_project_destination", path, intent: observationIntent, ...(cwd === undefined ? {} : { cwd }) } }, signal);
  if (reply.type === "workspace") {
    if (reply.reply.type === "observe_project_destination") return { type: "ready", value: reply.reply.observation };
    if (reply.reply.type === "project_onboarding_refused") return { type: "refused", refusal: reply.reply.refusal };
  }
  throw new Error("Expected an observed project destination");
}

/** Persist the request before sending and use its original command ID to read a lost receipt. */
export async function submitProjectOnboarding(client: GupsClient, request: ProjectOnboardingRequest): Promise<Receipt> {
  const reply = await client.call({ type: "workspace", call: { type: "submit_project_onboarding", request } });
  if (reply.type !== "workspace" || reply.reply.type !== "project_onboarding_submitted") throw new Error("Expected a project onboarding receipt");
  return reply.reply.receipt;
}

export async function projectRepository(client: GupsClient, project: string): Promise<ProjectOnboardingResult<ProjectRepository | null>> {
  const reply = await client.call({ type: "workspace", call: { type: "project_repository", project } });
  if (reply.type === "workspace") {
    if (reply.reply.type === "project_repository") return { type: "ready", value: reply.reply.repository ?? null };
    if (reply.reply.type === "project_onboarding_refused") return { type: "refused", refusal: reply.reply.refusal };
  }
  throw new Error("Expected project repository metadata");
}

export async function projectClones(client: GupsClient, project?: ProjectId): Promise<ProjectCloneList> {
  const reply = await client.call({ type: "workspace", call: { type: "project_clones", ...(project === undefined ? {} : { project }) } });
  if (reply.type !== "workspace" || reply.reply.type !== "project_clones") throw new Error("Expected project clones");
  return reply.reply.result;
}

/** Refetch the clone snapshot on Watching and Changed. Rejoin by project ID after reconnect. */
export function watchProjectClone(client: GupsClient, project: ProjectId) {
  return client.call({ type: "workspace", call: { type: "watch_project_clone", project } });
}

export async function controlProjectClone(client: GupsClient, request: ProjectCloneControl): Promise<ProjectCloneOutcome> {
  const reply = await client.call({ type: "workspace", call: { type: "control_project_clone", request } });
  if (reply.type !== "workspace" || reply.reply.type !== "project_clone_controlled") throw new Error("Expected project clone control outcome");
  return reply.reply.outcome;
}

export type ProjectClonesPageOptions = Omit<Extract<WorkspaceCall, { type: "project_clones_page" }>, "type">;

/** Read one page in tracker order. Pass next_after to continue. */
export async function projectClonesPage(client: GupsClient, options: ProjectClonesPageOptions = {}): Promise<ProjectClonePage> {
  const reply = await client.call({ type: "workspace", call: { ...options, type: "project_clones_page" } });
  if (reply.type !== "workspace" || reply.reply.type !== "project_clones_page") throw new Error("Expected a project clone page");
  return reply.reply.result;
}

/** Yield a reset page, then clone updates and removals across the local environment. */
export async function* watchProjectClones(client: GupsClient): AsyncGenerator<ProjectCloneWatchEvent> {
  const subscription = client.call({ type: "workspace", call: { type: "watch_project_clones" } });
  try {
    for await (const frame of subscription) {
      if (frame.frame !== "project_clones_item") throw new Error("Expected a project clone watch item");
      yield frame.body.event;
    }
  } finally {
    await subscription.cancel();
  }
}
