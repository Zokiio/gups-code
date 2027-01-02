import * as wire from "./generated/version";
import { sha256Hex } from "./sha256";
import { callNamesAntigravity } from "./generated/codec-lite";
import { canonicalUuid } from "./uuid";
import { canonicalGuestId, validIssued } from "./guest-share-status";
import type { InstanceBinding, ProviderKind, RuntimeModeLimit, TurnItemDetail, ApiError, Call, ClientTelemetryDimensions, ClientTelemetryEvent, ChildApprovalDecision, ChildApprovalTarget, ChildRequest, ClientFrame, Command, Cursor, DaemonLaunchStatus, FileContexts, GitTextGenerationRequest, GitTextGenerationResult, HtmlRenderChunk, HtmlRenderReadRequest, Hello, Message, MessageQuestionTurn, Permission, ProviderContextPlan, Question, Receipt, Reply, RunExecution, SecretRequestStatus, Selection, ServerFrame, SshEnvironmentTarget, SshPreflightOutcome, ThreadFamilyPage, Welcome, WorkspaceCall, WorktreeLayoutCommand, WorktreeLayoutCommandApproval, WorktreeThreadsPage } from "./generated/protocol";
import type { Transport } from "./transport";
import { liteCodec, type FrameCodec } from "./codec-lite";

export * from "./generated/version";

const optInFeatures: ReadonlyMap<string, number> = new Map([
  [wire.BUILTIN_PROVIDER_SWITCH_FEATURE, wire.BUILTIN_PROVIDER_SWITCH_MINOR],
  [wire.PULL_REQUEST_ARTIFACTS_FEATURE, wire.PULL_REQUEST_ARTIFACTS_MINOR],
  [wire.GIT_FETCH_COMMIT_FEATURE, wire.GIT_FETCH_COMMIT_MINOR],
  [wire.PROVIDER_MANAGEMENT_FEATURE, wire.PROVIDER_MANAGEMENT_MINOR],
  [wire.PROVIDER_USAGE_FEATURE, wire.PROVIDER_USAGE_MINOR],
  [wire.USAGE_SELECTION_FEATURE, wire.USAGE_SELECTION_MINOR],
  [wire.COPILOT_CLI_HISTORY_FEATURE, wire.COPILOT_CLI_HISTORY_MINOR],
  [wire.TOOL_FILE_OPERATIONS_FEATURE, wire.TOOL_FILE_OPERATIONS_MINOR],
  [wire.COMMAND_PREVIEW_FEATURE, wire.COMMAND_PREVIEW_MINOR],
  [wire.COMMAND_DISPLAY_FEATURE, wire.COMMAND_DISPLAY_MINOR],
  [wire.CACHE_PRICING_FEATURE, wire.CACHE_PRICING_MINOR],
  [wire.REPORTED_MODEL_FEATURE, wire.REPORTED_MODEL_MINOR],
  [wire.SCHEDULES_FEATURE, wire.SCHEDULES_MINOR],
  [wire.PREVIEW_AUTOMATION_FEATURE, wire.PREVIEW_AUTOMATION_MINOR],
  [wire.SCHEDULE_WEBHOOKS_FEATURE, wire.SCHEDULE_WEBHOOKS_MINOR],
  [wire.TURN_ITEM_DETAILS_FEATURE, wire.TURN_ITEM_DETAILS_MINOR],
  [wire.CATALOG_WATCH_RESUME_FEATURE, wire.CATALOG_WATCH_RESUME_MINOR],
  [wire.PROVIDER_HISTORY_FEATURE, wire.PROVIDER_HISTORY_MINOR],
  [wire.RUNNING_SUBAGENT_COUNT_FEATURE, wire.RUNNING_SUBAGENT_COUNT_MINOR],
  [wire.ENVIRONMENT_THEME_SYNTAX_FEATURE, wire.ENVIRONMENT_THEME_SYNTAX_MINOR],
  [wire.SERVICE_TIER_FEATURE, wire.SERVICE_TIER_MINOR],
  [wire.AUTO_COMPACT_THRESHOLD_FEATURE, wire.AUTO_COMPACT_THRESHOLD_MINOR],
  [wire.CURRENT_CONTEXT_FEATURE, wire.CURRENT_CONTEXT_MINOR],
  [wire.SECRET_REQUESTS_FEATURE, wire.SECRET_REQUESTS_MINOR],
  [wire.PRODUCT_TELEMETRY_CLIENT_FEATURE, wire.PRODUCT_TELEMETRY_CLIENT_MINOR],
  [wire.DIAGNOSTICS_TELEMETRY_V2_FEATURE, wire.DIAGNOSTICS_TELEMETRY_V2_MINOR],
  [wire.COPILOT_ASSISTED_PERMISSIONS_FEATURE, wire.COPILOT_ASSISTED_PERMISSIONS_MINOR],
  [wire.OBSERVABILITY_FEATURE, wire.OBSERVABILITY_MINOR],
  [wire.SHELL_STATE_FEATURE, wire.SHELL_STATE_MINOR],
  [wire.LIMIT_RECOVERY_FEATURE, wire.LIMIT_RECOVERY_MINOR],
  [wire.ROOT_SESSION_APPROVALS_FEATURE, wire.ROOT_SESSION_APPROVALS_MINOR],
  [wire.PROJECT_SETTINGS_FEATURE, wire.PROJECT_SETTINGS_MINOR],
  [wire.PROJECTS_SCRATCH_FEATURE, wire.PROJECTS_SCRATCH_MINOR],
  [wire.TERMINAL_CLEAR_FEATURE, wire.TERMINAL_CLEAR_MINOR],
  [wire.TERMINAL_TEARDOWN_V2_FEATURE, wire.TERMINAL_TEARDOWN_V2_MINOR],
  [wire.PULL_REQUEST_LINK_CREATED_SOURCE_FEATURE, wire.PULL_REQUEST_LINK_CREATED_SOURCE_MINOR],
  [wire.PULL_REQUEST_LINK_STACK_SOURCE_FEATURE, wire.PULL_REQUEST_LINK_STACK_SOURCE_MINOR],
  [wire.PULL_REQUEST_REVIEW_HEAD_GUARD_FEATURE, wire.PULL_REQUEST_REVIEW_HEAD_GUARD_MINOR],
  [wire.RESTART_CANCEL_REASON_FEATURE, wire.RESTART_CANCEL_REASON_MINOR],
  [wire.TASK_FOLDER_REMOVAL_FEATURE, wire.TASK_FOLDER_REMOVAL_MINOR],
  [wire.TASK_CANCEL_CHECKOUT_REMOVAL_FEATURE, wire.TASK_CANCEL_CHECKOUT_REMOVAL_MINOR],
  [wire.QUESTION_RESTART_RECOVERY_FEATURE, wire.QUESTION_RESTART_RECOVERY_MINOR],
  [wire.USAGE_FIELDS_FEATURE, wire.USAGE_FIELDS_MINOR],
  [wire.USAGE_LIMIT_SOURCES_FEATURE, wire.USAGE_LIMIT_SOURCES_MINOR],
  [wire.PULL_REQUEST_DETAILS_V2_FEATURE, wire.PULL_REQUEST_DETAILS_V2_MINOR],
  [wire.ANTIGRAVITY_FEATURE, wire.ANTIGRAVITY_MINOR],
  [wire.ANTIGRAVITY_QUESTIONS_FEATURE, wire.ANTIGRAVITY_QUESTIONS_MINOR],
  [wire.ANTIGRAVITY_DELEGATION_FEATURE, wire.ANTIGRAVITY_DELEGATION_MINOR],
  [wire.ANTIGRAVITY_AUTO_FEATURE, wire.ANTIGRAVITY_AUTO_MINOR],
  [wire.ANTIGRAVITY_CHILDREN_FEATURE, wire.ANTIGRAVITY_CHILDREN_MINOR],
  [wire.ANTIGRAVITY_MAINTENANCE_FEATURE, wire.ANTIGRAVITY_MAINTENANCE_MINOR],
  [wire.ANTIGRAVITY_ACCESS_FEATURE, wire.ANTIGRAVITY_ACCESS_MINOR],
  [wire.ANTIGRAVITY_ENTERPRISE_FEATURE, wire.ANTIGRAVITY_ENTERPRISE_MINOR],
  [wire.COPILOT_TOKEN_FEATURE, wire.COPILOT_TOKEN_MINOR],
  [wire.COPILOT_CONTEXT_WINDOW_FEATURE, wire.COPILOT_CONTEXT_WINDOW_MINOR],
  [wire.COPILOT_AGENTS_FEATURE, wire.COPILOT_AGENTS_MINOR],
  [wire.CLI_SIGN_IN_FEATURE, wire.CLI_SIGN_IN_MINOR],
  [wire.NATIVE_INSTALL_FEATURE, wire.NATIVE_INSTALL_MINOR],
  [wire.ANTIGRAVITY_SIGN_IN_FEATURE, wire.ANTIGRAVITY_SIGN_IN_MINOR],
  [wire.TURN_BINDING_FEATURE, wire.TURN_BINDING_MINOR],
  [wire.WORKFLOWS_FEATURE, wire.WORKFLOWS_MINOR],
  [wire.WORKFLOW_SIGNALS_FEATURE, wire.WORKFLOW_SIGNALS_MINOR],
  [wire.WORKFLOW_STORE_FEATURE, wire.WORKFLOW_STORE_MINOR],
  [wire.WORKFLOW_PULL_REQUESTS_FEATURE, wire.WORKFLOW_PULL_REQUESTS_MINOR],
  [wire.PULL_REQUEST_LIST_RANKING_FEATURE, wire.PULL_REQUEST_LIST_RANKING_MINOR],
  [wire.PULL_REQUEST_WRITES_V2_FEATURE, wire.PULL_REQUEST_WRITES_V2_MINOR],
  [wire.PULL_REQUEST_STACK_ACTIONS_FEATURE, wire.PULL_REQUEST_STACK_ACTIONS_MINOR],
  [wire.PULL_REQUEST_REVIEW_GUIDE_FEATURE, wire.PULL_REQUEST_REVIEW_GUIDE_MINOR],
  [wire.WORKTREE_LAYOUT_FEATURE, wire.WORKTREE_LAYOUT_MINOR],
  [wire.ISSUES_STANDALONE_FEATURE, wire.ISSUES_STANDALONE_MINOR],
  [wire.ISSUES_GIT_HOSTS_FEATURE, wire.ISSUES_GIT_HOSTS_MINOR],
  [wire.ISSUES_JIRA_FEATURE, wire.ISSUES_JIRA_MINOR],
  [wire.HTML_RENDER_FEATURE, wire.HTML_RENDER_MINOR],
  [wire.WORKTREE_READ_TOOLS_FEATURE, wire.WORKTREE_READ_TOOLS_MINOR],
  [wire.PULL_REQUEST_AGENT_TOOLS_FEATURE, wire.PULL_REQUEST_AGENT_TOOLS_MINOR],
  [wire.PULL_REQUEST_AGENT_WRITE_TOOLS_FEATURE, wire.PULL_REQUEST_AGENT_WRITE_TOOLS_MINOR],
  [wire.GRANTS_SCOPED_FEATURE, wire.GRANTS_SCOPED_MINOR],
  [wire.ISSUE_AGENT_TOOLS_FEATURE, wire.ISSUE_AGENT_TOOLS_MINOR],
  [wire.GUEST_SHARE_CHANGES_FEATURE, wire.GUEST_SHARE_CHANGES_MINOR],
  [wire.GUEST_SHARE_STATUS_FEATURE, wire.GUEST_SHARE_STATUS_MINOR],
  [wire.GUEST_SHARING_FEATURE, wire.GUEST_SHARING_MINOR],
  [wire.RELAY_FEATURE, wire.RELAY_MINOR],
  [wire.GUEST_RELAY_FEATURE, wire.GUEST_RELAY_MINOR],
  [wire.GUEST_RELAY_CHOICE_FEATURE, wire.GUEST_RELAY_CHOICE_MINOR],
  [wire.GUEST_QUEUED_CANCEL_FEATURE, wire.GUEST_QUEUED_CANCEL_MINOR],
  [wire.GUEST_ATTACHMENTS_FEATURE, wire.GUEST_ATTACHMENTS_MINOR],
  [wire.MANAGED_BY_FEATURE, wire.MANAGED_BY_MINOR],
  [wire.PAIRING_LOOKUP_FEATURE, wire.PAIRING_LOOKUP_MINOR],
  [wire.PEER_LINK_ACCESS_FEATURE, wire.PEER_LINK_ACCESS_MINOR],
  [wire.ENVIRONMENT_ICON_FEATURE, wire.ENVIRONMENT_ICON_MINOR],
  [wire.DIRECT_ROUTES_FEATURE, wire.DIRECT_ROUTES_MINOR],
  [wire.OUTSIDE_AGENTS_FEATURE, wire.OUTSIDE_AGENTS_MINOR],
  [wire.HOST_RESOURCES_FEATURE, wire.HOST_RESOURCES_MINOR],
  [wire.PROJECT_GROUPS_FEATURE, wire.PROJECT_GROUPS_MINOR],
  [wire.PULL_REQUEST_ROUTING_FEATURE, wire.PULL_REQUEST_ROUTING_MINOR],
  [wire.DETACHED_PROMPT_FEATURE, wire.DETACHED_PROMPT_MINOR],
  [wire.SETTLE_CONSENTS_FEATURE, wire.SETTLE_CONSENTS_MINOR],
  [wire.QUEUED_ATTACHMENT_FEATURE, wire.QUEUED_ATTACHMENT_MINOR],
  [wire.SCHEDULES_AGENT_TOOLS_FEATURE, wire.SCHEDULES_AGENT_TOOLS_MINOR],
  [wire.ENVIRONMENT_NAME_FEATURE, wire.ENVIRONMENT_NAME_MINOR],
  [wire.COMPUTER_NAME_FEATURE, wire.COMPUTER_NAME_MINOR],
  [wire.INSTALL_STATE_DETAILS_FEATURE, wire.INSTALL_STATE_DETAILS_MINOR],
  [wire.PAIRING_TICKETS_FEATURE, wire.PAIRING_TICKETS_MINOR],
  [wire.PEER_LINKS_FEATURE, wire.PEER_LINKS_MINOR],
  [wire.PEER_THREAD_READS_FEATURE, wire.PEER_THREAD_READS_MINOR],
  [wire.PEER_THREAD_ACTIONS_FEATURE, wire.PEER_THREAD_ACTIONS_MINOR],
  [wire.STORE_SCHEMA_FEATURE, wire.STORE_SCHEMA_MINOR],
  [wire.DESKTOP_UPDATES_FEATURE, wire.DESKTOP_UPDATES_MINOR],
  [wire.DAEMON_UPDATE_FEATURE, wire.DAEMON_UPDATE_MINOR],
  [wire.CONVERSATIONS_WORKSPACE_MOVE_FEATURE, wire.CONVERSATIONS_WORKSPACE_MOVE_MINOR],
  [wire.SOURCE_CONTROL_REPOSITORIES_FEATURE, wire.SOURCE_CONTROL_REPOSITORIES_MINOR],
]);

type ExecutionOptIn = "secret_requests" | "html_render" | "worktree_reads" | "pull_request_reads" | "pull_request_writes" | "issue_tools" | "schedule_tools" | "workflow_tools" | "browser_tools" | "antigravity_questions";

function executionOptedIn(execution: RunExecution, flag: ExecutionOptIn): boolean {
  if (flag === "antigravity_questions") {
    return execution.provider === "common" && execution.execution.kind === "antigravity" && execution.execution.questions;
  }
  if (execution.provider === "common") return execution.execution[flag] === true;
  return flag !== "browser_tools" && flag !== "workflow_tools" && execution[flag] === true;
}

function executionServiceTier(execution: RunExecution): boolean {
  const fields = execution.provider === "common" ? execution.execution : execution;
  return "service_tier" in fields && fields.service_tier != null;
}

function commandCarriesExecutionFlag(command: Command, flag: ExecutionOptIn): boolean {
  return commandCarriesExecution(command, (execution) => executionOptedIn(execution, flag))
    || (flag === "pull_request_writes" && command.type === "write_pull_request"
      && ["set_base", "set_reviewer_logins", "rerun_workflow"].includes(command.request.action.kind));
}

function submittedExecution(command: Command): RunExecution | undefined {
  switch (command.type) {
    case "send_turn":
    case "send_file_context":
    case "continue_run":
    case "enqueue_turn":
    case "enqueue_file_context":
      return command.execution;
    case "answer_question":
      return command.message_turn?.execution;
    case "restart_turn":
      return command.replacement.execution;
    case "save_schedule":
      return command.draft.execution;
    case "send_content_turn":
      return command.request.execution;
    case "send_provider_turn":
      return command.plan.execution;
    default:
      return undefined;
  }
}

function commandCarriesExecution(command: Command, carries: (execution: RunExecution) => boolean): boolean {
  switch (command.type) {
    case "send_content_turn":
    case "recover_content_goal": {
      const request = command.type === "send_content_turn" ? command.request : command.observed.request;
      return carries(request.execution)
        || (request.context != null && carries(request.context.execution));
    }
    case "rollback_thread":
      return carries(command.plan.execution);
    case "recover_provider_handoff":
    case "continue_rollback_files":
    case "recover_history":
      return carries(command.observed.plan.execution);
    case "fork_conversation":
      return carries(command.cut.execution);
    case "delegate_task":
    case "delegate_task_target":
      return carries(command.request.parent.execution);
    case "cancel_task":
    case "cancel_task_run":
    case "acknowledge_task_completion":
      return carries(command.parent.execution);
    default: {
      const execution = submittedExecution(command);
      return execution !== undefined && carries(execution);
    }
  }
}

function callCommand(call: Call): Command | undefined {
  switch (call.type) {
    case "submit":
    case "queue_action_receipt":
    case "provider_action_receipt":
    case "script_receipt":
    case "policy_receipt":
    case "background_receipt":
    case "history_receipt":
    case "provider_selection_receipt":
      return call.command.command;
    case "tr":
      return call.e[1];
    case "provider_interactive_read":
      return call.request.kind === "receipt" ? call.request.command.command : undefined;
    case "workspace":
      return call.call.type === "hold_worktree_setup_send" ? call.call.command.command : undefined;
    default:
      return undefined;
  }
}

function requiresAntigravityDelegation(call: Call): boolean {
  if (call.type !== "submit" && !(call.type === "workspace" && call.call.type === "hold_worktree_setup_send")) return false;
  const command = callCommand(call);
  if (!command) return false;
  if (command.type === "delegate_task_target" && command.target.provider === "antigravity") return true;
  const delegate = command.type === "delegate_task" || command.type === "delegate_task_target";
  const run = delegate ? command.request.parent.execution : submittedExecution(command);
  return run?.provider === "common" && run.execution.kind === "antigravity"
    && (delegate || run.execution.task_tools?.startsWith("local_") === true);
}

function requiresAuto(call: Call, provider: "antigravity" | "copilot"): boolean {
  const usesAuto = (execution: RunExecution) => execution.provider === "common"
    && execution.execution.kind === provider && execution.execution.modes.runtime === "auto";
  if (call.type === "policy_plan") {
    return call.request.observed.binding.continuation.kind === provider && call.request.modes.runtime === "auto";
  }
  if (call.type === "provider_context_plan") return usesAuto(call.execution);
  if (call.type === "task_status") return usesAuto(call.parent.execution);
  const command = callCommand(call);
  if (!command) return false;
  switch (command.type) {
    case "create_policy_thread":
      return command.binding.continuation.kind === provider && command.saved?.runtime === "auto";
    case "set_runtime_policy":
      return command.plan.request.observed.binding.continuation.kind === provider
        && command.plan.request.modes.runtime === "auto";
    case "delegate_task_target": {
      const execution = command.request.parent.execution;
      return usesAuto(execution)
        || (command.target.provider === provider && execution.provider === "common"
          && execution.execution.modes.runtime === "auto");
    }
    default:
      return commandCarriesExecution(command, usesAuto);
  }
}

function usesGitHostIssues(tracker: string, host?: string | null): boolean {
  const name = host?.trim().toLowerCase();
  return ["gitlab", "forgejo", "azure-devops", "gitcafe"].includes(tracker) || (tracker === "github" && !!name
    && !["github.com", "www.github.com", "ssh.github.com"].includes(name) && !name.endsWith(".ghe.com"));
}

function requiresExecutionFlag(call: Call, flag: ExecutionOptIn): boolean {
  switch (call.type) {
    case "read_html_render":
      return flag === "html_render";
    case "secret_answer":
    case "secret_request_status":
      return flag === "secret_requests";
    case "provider_context_plan":
      return executionOptedIn(call.execution, flag);
    case "task_status":
      return executionOptedIn(call.parent.execution, flag);
    default: {
      const command = callCommand(call);
      return command !== undefined && commandCarriesExecutionFlag(command, flag);
    }
  }
}

function requiresQuestionRestartRecovery(call: Call): boolean {
  const command = callCommand(call);
  return command?.type === "dismiss_question"
    || (command?.type === "answer_question" && command.message_turn != null);
}

function requiresJiraIssues(call: Call): boolean {
  const scoped = (issue: { tracker: string; workspace?: string | null }) =>
    issue.tracker === "jira" || issue.workspace != null;
  if (call.type === "workspace") {
    const read = call.call;
    switch (read.type) {
      case "issue_detail":
      case "issue_comments":
      case "issue_templates":
      case "issue_create":
      case "issue_update":
      case "issue_set_state":
      case "issue_react":
        return scoped(read.input);
      case "issue_candidates":
        return scoped(read.input) || read.input.query != null;
      case "issue_comment":
        return scoped(read.input) || read.input.audience != null;
      case "issue_linked_threads":
        return scoped(read.issue);
      case "issue_trackers_connect":
        return read.input.tracker === "jira" || read.input.fields != null;
      case "issue_trackers_bind_project":
        return read.input.binding?.tracker === "jira";
    }
  }
  const command = callCommand(call);
  if (command?.type === "link_thread_issue") return scoped(command.link);
  if (command?.type === "unlink_thread_issue") return scoped(command.issue);
  return false;
}

function requiresCopilotContextWindow(call: Call): boolean {
  const isLong = (model: string | null | undefined) => model?.startsWith("copilot:long_context:") === true;
  const execution = (run: RunExecution) => run.provider === "common"
    && run.execution.kind === "copilot" && isLong(run.execution.model);
  const selected = (selection: Selection) => selection.target.continuation.kind === "copilot"
    && isLong(selection.model);
  const planned = (plan: ProviderContextPlan | null | undefined) => plan?.execution.provider === "common"
    && plan.execution.execution.kind === "copilot"
    && (isLong(plan.native.model) || isLong(plan.assessment.selection.model));
  if (call.type === "provider_context_plan") return execution(call.execution);
  if (call.type === "task_status") return execution(call.parent.execution);
  if (call.type === "provider_selection_plan") return selected(call.selection);
  const command = callCommand(call);
  if (!command) return false;
  if (commandCarriesExecution(command, execution)) return true;
  switch (command.type) {
    case "edit_queued":
    case "edit_queued_context":
    case "steer":
      return isLong(command.model_selection?.model);
    case "switch_provider":
      return selected(command.selection);
    case "recover_provider_handoff":
      return selected(command.observed.plan.selection);
    case "delegate_task_target":
      return command.target.provider === "copilot" && isLong(command.target.model);
    case "update_project": {
      const edit = command.update.default_model_selection;
      return edit?.kind === "set" && isLong(edit.value?.model.trim());
    }
    case "send_provider_turn":
      return planned(command.plan);
    case "send_content_turn":
      return planned(command.request.context);
    case "recover_content_goal":
      return planned(command.observed.request.context);
    default:
      return false;
  }
}

function requiresSelectionOption(call: Call, key: "service_tier" | "copilot_agent"): boolean {
  const present = (execution: RunExecution) => key === "service_tier"
    ? executionServiceTier(execution)
    : execution.provider === "common" && execution.execution.copilot_agent != null;
  switch (call.type) {
    case "provider_context_plan":
      return present(call.execution);
    case "task_status":
      return present(call.parent.execution);
    case "provider_selection_plan":
      return call.selection[key] != null;
  }
  const command = callCommand(call);
  if (!command) return false;
  if (commandCarriesExecution(command, present)) return true;
  switch (command.type) {
    case "edit_queued":
    case "edit_queued_context":
    case "steer":
      return command.model_selection?.[key] != null;
    case "fork_thread":
      return key === "copilot_agent" && command.request.copilot_agent != null;
    case "switch_provider":
      return command.selection[key] != null;
    case "recover_provider_handoff":
      return command.observed.plan.selection[key] != null;
    default:
      return false;
  }
}

function isSourceControlRepositoryCall(call: Call): boolean {
  return call.type === "source_control_lookup_repository" || call.type === "source_control_publish_repository";
}

function requiresPullRequestRouting(call: Call): boolean {
  if (call.type === "workspace") {
    const operation = call.call;
    return operation.type === "pull_request_routing" || operation.type === "pull_request_routing_identity"
      || operation.type === "report_pull_request_state"
      || ("expected_account" in operation && operation.expected_account != null);
  }
  if (call.type !== "submit") return false;
  const command = call.command.command;
  switch (command.type) {
    case "merge_pull_request":
    case "change_pull_request":
    case "write_pull_request":
    case "mutate_pull_request_review":
      return command.request.expected_account != null;
    default:
      return false;
  }
}

function optInFeature(call: Call): string | undefined {
  if (call.type === "desktop_update" || call.type === "watch_desktop_updates") return wire.DESKTOP_UPDATES_FEATURE;
  const action = callCommand(call);
  if (action?.type === "sync_git" && action.sync.type === "fetch_commit") return wire.GIT_FETCH_COMMIT_FEATURE;
  if (call.type === "watch" && call.detach_prompt) return wire.DETACHED_PROMPT_FEATURE;
  if (call.type === "watch_command_output" && call.display) return wire.COMMAND_DISPLAY_FEATURE;
  if (call.type === "workflows") return wire.WORKFLOWS_FEATURE;
  if (call.type === "settle") return wire.SETTLE_CONSENTS_FEATURE;
  if (call.type === "guest_attachment_read" || call.type === "guest_attachment_promote") {
    return wire.GUEST_ATTACHMENTS_FEATURE;
  }
  if (call.type === "guest_share_change" || call.type === "guest_share_receipt") {
    if (call.request.operation.type === "answer" && call.request.operation.queue != null) {
      return wire.GUEST_QUEUED_CANCEL_FEATURE;
    }
    return call.request.operation.type === "stop" ? wire.GUEST_SHARE_CHANGES_FEATURE : wire.GUEST_SHARING_FEATURE;
  }
  if (call.type === "guest_share_link" && call.guest_relay) return wire.GUEST_RELAY_CHOICE_FEATURE;
  if (call.type === "guest_share_preview" || call.type === "guest_share_link" || call.type === "watch_guest_shares") {
    return wire.GUEST_SHARING_FEATURE;
  }
  if (call.type === "relay_state" || call.type === "set_relay") return wire.RELAY_FEATURE;
  if (call.type === "set_guest_relay") return wire.GUEST_RELAY_FEATURE;
  if (call.type === "set_environment_icon" || call.type === "watch_environment_machine") return wire.ENVIRONMENT_ICON_FEATURE;
  if (call.type === "direct_routes") return wire.DIRECT_ROUTES_FEATURE;
  if (call.type === "outside_agent_endpoint" || call.type === "revoke_other_outside_agents") return wire.OUTSIDE_AGENTS_FEATURE;
  if (call.type === "host_resources") return wire.HOST_RESOURCES_FEATURE;
  if (call.type === "project_groups") return wire.PROJECT_GROUPS_FEATURE;
  if (call.type === "pair_peer_link" || call.type === "peer_link_ticket" || (
    call.type === "create_peer_link" && (call.code != null || call.access != null || call.addresses != null
      || call.expected_environment != null || call.keep_linked === true)
  )) return wire.PEER_LINK_ACCESS_FEATURE;
  if (call.type === "guest_share_status") return wire.GUEST_SHARE_STATUS_FEATURE;
  if (requiresJiraIssues(call)) return wire.ISSUES_JIRA_FEATURE;
  if (call.type === "read_turn_item_detail") return wire.TURN_ITEM_DETAILS_FEATURE;
  if (call.type === "set_environment_name" || call.type === "watch_environment_name") return wire.ENVIRONMENT_NAME_FEATURE;
  if (call.type === "publish_environment_theme" && call.theme.syntax != null) return wire.ENVIRONMENT_THEME_SYNTAX_FEATURE;
  if (
    call.type === "create_pairing_ticket" ||
    call.type === "access_state" ||
    call.type === "watch_access" ||
    call.type === "revoke_grant" ||
    call.type === "revoke_pairing_ticket"
  ) return wire.PAIRING_TICKETS_FEATURE;
  if (
    call.type === "create_peer_link_ticket" ||
    call.type === "create_peer_link" ||
    call.type === "peer_links" ||
    call.type === "probe_peer_link" ||
    call.type === "remove_peer_link"
  ) return wire.PEER_LINKS_FEATURE;
  if (call.type === "peer_thread_read") return wire.PEER_THREAD_READS_FEATURE;
  if (call.type === "peer_thread_action") return wire.PEER_THREAD_ACTIONS_FEATURE;
  if (
    call.type === "daemon_update_status" ||
    call.type === "stage_daemon_update" ||
    call.type === "apply_daemon_update" ||
    call.type === "daemon_update_outcome" ||
    call.type === "watch_daemon_update"
  ) return wire.DAEMON_UPDATE_FEATURE;
  if (call.type === "submit" && call.command.command.type === "move_thread_workspace") {
    return wire.CONVERSATIONS_WORKSPACE_MOVE_FEATURE;
  }
  if (isSourceControlRepositoryCall(call)) return wire.SOURCE_CONTROL_REPOSITORIES_FEATURE;
  if (call.type === "report_product_telemetry") return wire.PRODUCT_TELEMETRY_CLIENT_FEATURE;
  if (requiresAuto(call, "copilot")) return wire.COPILOT_ASSISTED_PERMISSIONS_FEATURE;
  if (call.type === "signal_process" || call.type === "retry_resource_telemetry") {
    return wire.DIAGNOSTICS_TELEMETRY_V2_FEATURE;
  }
  if (call.type === "workspace") {
    const read = call.call;
    switch (read.type) {
      case "queued_attachment_read":
        return wire.QUEUED_ATTACHMENT_FEATURE;
      case "layout_commands":
      case "approve_layout_commands":
        return wire.WORKTREE_LAYOUT_FEATURE;
      case "watch_thread_issue_sync":
        return wire.ISSUES_STANDALONE_FEATURE;
      case "issue_detail":
      case "issue_comments":
      case "issue_templates":
      case "issue_candidates":
        if (usesGitHostIssues(read.input.tracker, read.input.host)) return wire.ISSUES_GIT_HOSTS_FEATURE;
        break;
      case "issue_linked_threads":
        if (usesGitHostIssues(read.issue.tracker, read.issue.host)) return wire.ISSUES_GIT_HOSTS_FEATURE;
        break;
      case "issue_list":
        if (read.input.involvement === "mine") return wire.ISSUES_STANDALONE_FEATURE;
        break;
      case "issue_trackers_connect":
        if (read.input.accountId != null || read.input.addAccount != null) return wire.ISSUES_STANDALONE_FEATURE;
        break;
      case "issue_trackers_bind_project":
        if (read.input.accountId != null || read.input.binding?.accountId != null
          || read.input.binding?.additionalScopes != null) return wire.ISSUES_STANDALONE_FEATURE;
        break;
      case "pull_request_artifacts":
        return wire.PULL_REQUEST_ARTIFACTS_FEATURE;
      case "pull_request_review_guide":
      case "generate_pull_request_review_guide":
        return wire.PULL_REQUEST_REVIEW_GUIDE_FEATURE;
      case "pull_request_management_operations":
        return wire.PULL_REQUEST_STACK_ACTIONS_FEATURE;
      case "pull_request_reviewer_candidates":
      case "pull_request_label_candidates":
      case "pull_request_write_operations":
        return wire.PULL_REQUEST_WRITES_V2_FEATURE;
      case "pull_request_commits":
      case "pull_request_change_breakdown":
      case "pull_request_list_stats":
      case "pull_request_filter_options":
        return wire.PULL_REQUEST_DETAILS_V2_FEATURE;
      case "pull_request_files":
      case "pull_request_file_patch":
        if (read.commit != null) return wire.PULL_REQUEST_DETAILS_V2_FEATURE;
        break;
    }
  }
  const command = call.type === "submit" ? call.command.command : call.type === "tr" ? call.e[1] : undefined;
  if (command?.type === "merge_pull_request" || command?.type === "change_pull_request") {
    const { request } = command;
    if (request.stack_number != null || request.expected_stack_heads != null
      || (command.type === "change_pull_request" &&
        (command.request.action === "revert" || command.request.action === "approve_workflows"))) {
      return wire.PULL_REQUEST_STACK_ACTIONS_FEATURE;
    }
  }
  if (command?.type === "write_pull_request") {
    const { kind } = command.request.action;
    if (kind === "request_reviewers" || kind === "set_labels") return wire.PULL_REQUEST_WRITES_V2_FEATURE;
  }
  if (call.type === "usage_limit_sources" || call.type === "watch_usage_limit_sources"
    || call.type === "usage_limit_source_consume_reset_credit" || call.type === "set_usage_limit_source_secret") {
    return wire.USAGE_LIMIT_SOURCES_FEATURE;
  }
  if (call.type === "workspace" && (
    call.call.type === "observe_task_folder_removal" ||
    call.call.type === "task_folder_removal_operations"
  )) return wire.TASK_FOLDER_REMOVAL_FEATURE;
  if ((call.type === "submit" || call.type === "history_receipt") && (
    call.command.command.type === "remove_task_folder" ||
    call.command.command.type === "check_task_folder_removal" ||
    call.command.command.type === "acknowledge_task_folder_removal"
  )) return wire.TASK_FOLDER_REMOVAL_FEATURE;
  if (call.type === "observability_status" || call.type === "check_otlp_endpoint" ||
      call.type === "trace_diagnostics") return wire.OBSERVABILITY_FEATURE;
  if (call.type === "submit" && call.command.command.type === "answer"
      && call.command.command.for_session === true) return wire.ROOT_SESSION_APPROVALS_FEATURE;
  if (call.type === "submit" && call.command.command.type === "update_conversation_status"
      && call.command.command.action.kind === "set_limit_recovery") return wire.LIMIT_RECOVERY_FEATURE;
  if (call.type === "ensure_scratch_project" || call.type === "create_scratch_thread_folder") return wire.PROJECTS_SCRATCH_FEATURE;
  if (call.type === "project_favicon_read") return wire.PROJECT_SETTINGS_FEATURE;
  if (call.type === "terminal_clear") return wire.TERMINAL_CLEAR_FEATURE;
  if (call.type === "terminal_recheck_cleanup") return wire.TERMINAL_TEARDOWN_V2_FEATURE;
  if (call.type === "submit" && call.command.command.type === "update_project") {
    const { update } = call.command.command;
    if (update.scripts != null
      || update.default_thread_env_mode?.kind === "set"
      || update.favicon_path?.kind === "set") return wire.PROJECT_SETTINGS_FEATURE;
  }
}
export type ConnectionOptions = {
  client: string;
  requiredFeatures?: string[];
  supportedFeatures?: string[];
  clientTelemetry?: ClientTelemetryDimensions | undefined;
  codec?: FrameCodec | undefined;
};

/** Require worktree read tools on this connection. */
export function withWorktreeReadTools(options: ConnectionOptions): ConnectionOptions {
  return {
    ...options,
    requiredFeatures: [...new Set([...(options.requiredFeatures ?? []), wire.WORKTREE_READ_TOOLS_FEATURE])],
  };
}

/** Require stack link provenance on this connection. */
export function withPullRequestLinkStackSource(options: ConnectionOptions): ConnectionOptions {
  return {
    ...options,
    requiredFeatures: [...new Set([...(options.requiredFeatures ?? []), wire.PULL_REQUEST_LINK_STACK_SOURCE_FEATURE])],
  };
}

type ThreadFamilyRequest = Omit<Extract<Call, { type: "thread_family" }>, "type">;
type WorktreeThreadsRequest = Omit<Extract<Call, { type: "worktree_threads" }>, "type">;
type ThreadId = Extract<Call, { type: "close_retained_session" }>["thread"];
type WorkspaceRequest<T extends WorkspaceCall["type"]> = Omit<Extract<WorkspaceCall, { type: T }>, "type">;
export type ProviderMaintenanceStatus = Extract<Reply, { type: "provider_maintenance" }>["status"];
const THREAD_READ_PROFILE = /"task_tools":"[a-z0-9_]*thread_read_v1"/;
const THREAD_TOOLS_PROFILE = /"task_tools":"[a-z0-9_]*thread_tools_v1"/;
export class RemoteError extends Error {
  constructor(readonly detail: ApiError) { super(detail.message); }
}
/**
 * gupd's connection-wide fatal frame. Every call still pending on the connection rejects with it,
 * so it never answers any one of them: a submit it ends may have been admitted.
 */
export interface FileEditDigestInput {
  readonly project: string;
  readonly store: string;
  readonly path: string;
  readonly expected_revision: string;
  readonly contents: string;
}

/** A guarded file edit whose outcome could not be confirmed: it may or may not have applied.
 * Look up the durable receipt via `fileWriteReceipt` with the original `(project, id, store, digest)`
 * before deciding again; never resend the write on a guess. */
export class FileEditOutcomeUnknownError extends Error {
  constructor(readonly reason: unknown) {
    super("Workspace file edit outcome unknown; look up the receipt before deciding again");
  }
}

const FILE_EDIT_PREFIX_BYTES = new TextEncoder().encode(wire.FILE_EDIT_DIGEST_PREFIX);

/** Canonical SHA-256 hex digest of a guarded file edit payload (`gups.file.edit.v1\0` +
 * big-endian u64 UTF-8 byte-length-prefixed `project`, `store`, `path`, `expected_revision`, `contents`).
 * Valid uppercase or compact 32-hex UUIDs in `project`/`store` are canonicalized to lowercase
 * hyphenated form to match `gupd`'s UUID serialization. */
export async function fileEditDigest(input: FileEditDigestInput): Promise<string> {
  const project = canonicalUuid(input.project);
  const store = canonicalUuid(input.store);
  const path = input.path;
  const expectedRevision = input.expected_revision;
  const contents = input.contents;
  const encoder = new TextEncoder();
  const fields = [
    encoder.encode(project),
    encoder.encode(store),
    encoder.encode(path),
    encoder.encode(expectedRevision),
    encoder.encode(contents),
  ];
  let total = FILE_EDIT_PREFIX_BYTES.byteLength;
  for (const field of fields) total += 8 + field.byteLength;
  const buffer = new ArrayBuffer(total);
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  let offset = 0;
  bytes.set(FILE_EDIT_PREFIX_BYTES, offset);
  offset += FILE_EDIT_PREFIX_BYTES.byteLength;
  for (const field of fields) {
    view.setBigUint64(offset, BigInt(field.byteLength), false);
    offset += 8;
    bytes.set(field, offset);
    offset += field.byteLength;
  }
  return sha256Hex(bytes);
}

export class ConnectionFatalError extends RemoteError {}
/** A unary request refused by its own synchronous preflight, before it was registered or reached
 * the transport (closed connection, invalid frame or over the negotiated size): nothing was sent,
 * so nothing about it is uncertain. Never broadcast to other calls. */
export class RequestNotSentError extends Error {}
function missingCapability(feature: string, required_minor: number) {
  return new RemoteError({
    code: "invalid",
    message: "Capability was not negotiated on this connection",
    missing_feature: { feature, required_minor },
  });
}
function missingTerminalLifecycle() {
  return new RemoteError({
    code: "invalid", message: "Terminal lifecycle was not negotiated on this connection",
    missing_feature: { feature: wire.TERMINAL_LIFECYCLE_FEATURE, required_minor: wire.TERMINAL_LIFECYCLE_MINOR },
  });
}
export class HandshakeError extends Error {
  constructor(readonly response: Extract<ServerFrame, { frame: "incompatible" | "refused" }>) {
    super(response.frame === "incompatible" ? response.body.message : response.body.error.message);
  }
}
type BackgroundPageCall = Extract<Call, { type: "background_page" }>;
type StopOwnersRequest = Extract<Extract<Command, { type: "background" }>["request"], { kind: "stop_owners" }>;
type ChildStopCursor = Extract<NonNullable<BackgroundPageCall["after"]>, { section: "child_stops" }>;

export type StreamingCall = Extract<Call, { type: "preview_host_attach" | "watch" | "terminal_attach" | "watch_terminals" | "watch_command_output" | "watch_prompt_suggestion" | "watch_startup_phase" | "watch_document" | "watch_resource_telemetry" | "watch_usage_limit_sources" | "watch_environment_themes" | "watch_environment_name" | "watch_environment_machine" | "watch_access" | "watch_guest_shares" | "watch_desktop_updates" | "watch_daemon_update" | "watch_loopback_tunnel" | "watch_port_forward_leases" }> | (Extract<Call, { type: "workspace" }> & { call: Extract<Extract<Call, { type: "workspace" }>["call"], { type: "watch" | "watch_projects" | "watch_project_clone" | "watch_project_clones" | "watch_thread_issue_sync" }> });
export type UnaryCall = Exclude<Call, StreamingCall>;
export type StreamItem = Extract<ServerFrame, { frame: "preview_host_attached" | "preview_automation_request" | "item" | "workspace_item" | "project_clones_item" | "thread_issue_sync_item" | "terminal_item" | "terminal_activity" | "terminal_list_changed" | "command_output" | "prompt_suggestion" | "startup_phase" | "document_changed" | "resource_telemetry" | "usage_limit_sources_item" | "environment_themes" | "environment_name" | "environment_machine" | "access_changed" | "guest_shares" | "desktop_update_event" | "daemon_update_state" | "loopback_tunnel_state" | "port_forward_lease_update" }>;
export class CommandOutputLaggedError extends Error { constructor() { super("Command output subscriber lagged; subscribe again for a replacement"); } }
/** A document watch lost revision continuity. Open a new watch for current state. */
export class DocumentWatchGapError extends Error {
  constructor(readonly namespace: string, readonly expectedRevision: number, readonly receivedRevision: number) {
    super(`Document watch revision gap for ${namespace}: expected ${expectedRevision}, received ${receivedRevision}`);
  }
}
export class Subscription implements AsyncIterableIterator<StreamItem> {
  private queue: StreamItem[] = [];
  private waiting: { resolve: (v: IteratorResult<StreamItem>) => void; reject: (e: Error) => void }[] = [];
  private ended = false;
  private error?: Error | undefined;
  private initialDelivered = false;
  private resumeCursor?: Cursor | undefined;
  private cancellation?: Promise<void>;
  private resolveClosed: () => void = () => {};
  /** Resolves on local cancellation or remote termination, before queued items are drained. */
  readonly closed = new Promise<void>(resolve => { this.resolveClosed = resolve; });
  constructor(private readonly cancelCall: () => Promise<void>, private readonly maxQueue = Infinity, private readonly latest = false, private readonly overflow = (_item: StreamItem): Error => new CommandOutputLaggedError()) {}
  [Symbol.asyncIterator]() { return this; }
  next(): Promise<IteratorResult<StreamItem>> {
    const value = this.queue.shift();
    if (value) return Promise.resolve(this.deliver(value));
    if (this.error) return Promise.reject(this.error);
    if (this.ended) return Promise.resolve({ value: undefined, done: true });
    return new Promise((resolve, reject) => this.waiting.push({ resolve, reject }));
  }
  push(value: StreamItem) {
    if (this.ended) return;
    const waiter = this.waiting.shift();
    if (waiter) waiter.resolve(this.deliver(value));
    else if (this.latest) {
      // Preserve the initial nullable snapshot, then retain only the latest update.
      const initial = this.queue[0];
      this.queue = !this.initialDelivered && initial ? [initial, value] : [value];
    }
    else if (this.queue.length >= this.maxQueue) { this.queue = []; this.end(this.overflow(value)); void this.cancelCall().catch(() => {}); }
    else this.queue.push(value);
  }
  /** The last completed catalog cursor delivered by next(). Save it after applying the update. */
  catalogResumeCursor(): Cursor | undefined {
    return this.resumeCursor && { ...this.resumeCursor };
  }
  private deliver(value: StreamItem): IteratorResult<StreamItem> {
    this.initialDelivered = true;
    if (value.frame === "item") {
      const update = value.body.update;
      const cursor = update.type === "reset" ? update.snapshot.cursor
        : update.type === "changes" ? update.through
        : update.type === "catalog_pages_end" ? update.cursor : undefined;
      if (cursor) this.resumeCursor = cursor.catalog_resume ? { ...cursor } : undefined;
    }
    return { value, done: false };
  }
  end(error?: Error) {
    if (this.ended) return;
    this.ended = true; this.error = error;
    this.resolveClosed();
    for (const waiter of this.waiting.splice(0)) {
      if (error) waiter.reject(error); else waiter.resolve({ value: undefined, done: true });
    }
  }
  /** Ends pending reads immediately and sends Cancel once. Discards queued items. */
  cancel(): Promise<void> {
    if (this.cancellation) return this.cancellation;
    this.queue = [];
    if (this.ended) return Promise.resolve();
    this.end();
    return this.cancellation = this.cancelCall();
  }
  async return(): Promise<IteratorResult<StreamItem>> { await this.cancel(); return { value: undefined, done: true }; }
}
type WatchState = { phase: "watching" | "recovering" | "cancelled"; id: number; call: Extract<Call, { type: "watch" }>; sub: Subscription; catalogCursor?: Cursor | undefined; catalogBase?: Cursor | undefined; base?: { message: Message; bytes: number } | undefined };
export const runFailureFeature = wire.RUN_FAILURE_FEATURE;
/** Workspace calls gupd runs at once for one connection (`max_workspace_jobs`, `crates/daemon/src/lib.rs`). */
const WORKSPACE_JOBS = 4;
const REVIEW_JOBS = 2;

function isWorkspaceReview(call: WorkspaceCall) {
  return call.type === "review_diff_preview" || call.type === "review_branch_commits"
    || call.type === "review_diff_file_contents" || call.type === "pull_request_diff_file_contents";
}

class WorkspaceSlots {
  private active = 0;
  private readonly queue: (() => void)[] = [];

  constructor(private readonly limit: number) {}

  async run<T>(work: () => Promise<T>, signal?: AbortSignal): Promise<T> {
    if (this.active >= this.limit) await queueTurn(this.queue, signal);
    else this.active++;
    try {
      if (signal?.aborted) throw abortReason(signal);
      return await work();
    } finally {
      const next = this.queue.shift();
      if (next) next();
      else this.active--;
    }
  }
}

/** Cancelled workspace calls a connection remembers by id; older ones are remembered as a range. */
export const MAX_CANCELLED_WORKSPACE_CALL_IDS = 1024;

function gitTextGenerationMissing(): RemoteError {
  return new RemoteError({
    code: "invalid",
    message: "Git text generation was not negotiated on this connection",
    missing_feature: { feature: wire.GIT_TEXT_GENERATION_FEATURE, required_minor: wire.GIT_TEXT_GENERATION_MINOR },
  });
}

function threadFamilyMissing(): RemoteError {
  return new RemoteError({
    code: "invalid",
    message: "Thread family reads were not negotiated on this connection",
    missing_feature: { feature: wire.THREAD_FAMILY_FEATURE, required_minor: wire.THREAD_FAMILY_MINOR },
  });
}

// A restarting peer can release the pipe before cleanup. Preserve the error that ended the call.
async function closeAfterFailure(transport: Transport) {
  try { await transport.close(); } catch {}
}

export class GupsClient {
  private watches = new Map<number, WatchState>();
  private commandStreams = new Map<number, "initial" | "raw" | "display">();
  private telemetryStreams = new Set<number>();
  private usageLimitSourceStreams = new Set<number>();
  private suggestionStreams = new Set<number>();
  private startupPhaseStreams = new Map<number, string>();
  private themeStreams = new Set<number>();
  private environmentNameStreams = new Set<number>();
  private environmentMachineStreams = new Set<number>();
  private accessStreams = new Set<number>();
  private guestShareStreams = new Set<number>();
  private desktopUpdateStreams = new Set<number>();
  private daemonUpdateStreams = new Set<number>();
  private workspaceStreams = new Map<number, "project_clones_item" | "thread_issue_sync_item">();
  private previewStreams = new Map<number, "attaching" | "attached">();
  private tunnelStreams = new Map<number, "loopback_tunnel_state" | "port_forward_lease_update">();
  private documentStreams = new Map<number, { namespace: string; revision: number | null }>();
  private retired = new Set<number>();
  /**
   * Cancelled unary calls (including workspace calls), whose late reply/error gupd may have sent
   * before reading the cancel (or for non-cancellable calls, after the caller stopped waiting).
   * The newest are kept; every id up to `cancelledWorkspaceEvicted` that is not pending is one too.
   */
  private cancelledWorkspace = new Set<number>();
  private cancelledWorkspaceEvicted = 0;
  private cancelWorkspace(id: number) {
    if (this.cancelledWorkspace.size >= MAX_CANCELLED_WORKSPACE_CALL_IDS) {
      const oldest = this.cancelledWorkspace.values().next().value!;
      this.cancelledWorkspace.delete(oldest);
      this.cancelledWorkspaceEvicted = Math.max(this.cancelledWorkspaceEvicted, oldest);
    }
    this.cancelledWorkspace.add(id);
  }
  private nextId = 1;
  private pending = new Map<number, { resolve: (reply: Reply) => void; reject: (error: Error) => void } | Subscription>();
  private removers: (() => void)[] = [];
  private closed = false;
  private readonly workspaceJobs = new WorkspaceSlots(WORKSPACE_JOBS);
  private readonly reviewJobs = new WorkspaceSlots(REVIEW_JOBS);
  protected constructor(
    private transport: Transport,
    readonly welcome: Welcome,
    private readonly supported: ReadonlySet<string>,
    private readonly codec: FrameCodec,
  ) {}
  runFailureClassificationNegotiated(): boolean {
    return Math.min(wire.SDK_PROTOCOL_MINOR, this.welcome.protocol.minor) >= wire.RUN_FAILURE_CLASSIFICATION_MINOR
      && this.supported.has(wire.RUN_FAILURE_CLASSIFICATION_FEATURE)
      && this.welcome.features.includes(wire.RUN_FAILURE_CLASSIFICATION_FEATURE);
  }
  private featureNegotiated(feature: string, minor: number): boolean {
    return Math.min(wire.SDK_PROTOCOL_MINOR, this.welcome.protocol.minor) >= minor
      && this.supported.has(feature)
      && this.welcome.features.includes(feature);
  }
  commandOutputNegotiated(): boolean {
    return [wire.PROVIDER_INSTANCES_FEATURE, wire.STREAMING_FEATURE, wire.COMMAND_OUTPUT_FEATURE]
      .every(feature => this.featureNegotiated(feature, wire.STREAMING_MINOR));
  }
  commandDisplayNegotiated(): boolean {
    return this.commandOutputNegotiated() && this.featureNegotiated(wire.COMMAND_DISPLAY_FEATURE, wire.COMMAND_DISPLAY_MINOR);
  }
  builtinProviderSwitchNegotiated(): boolean {
    return this.featureNegotiated(wire.PROVIDER_INSTANCES_FEATURE, wire.PROVIDER_ACCOUNTS_MINOR)
      && this.featureNegotiated(wire.PROVIDER_INSTANCE_MANAGEMENT_FEATURE, wire.PROVIDER_ACCOUNTS_MINOR)
      && this.featureNegotiated(wire.BUILTIN_PROVIDER_SWITCH_FEATURE, wire.BUILTIN_PROVIDER_SWITCH_MINOR);
  }
  turnBindingNegotiated(): boolean {
    return this.featureNegotiated(wire.TURN_BINDING_FEATURE, wire.TURN_BINDING_MINOR);
  }
  antigravityNegotiated(): boolean {
    return this.featureNegotiated(wire.ANTIGRAVITY_FEATURE, wire.ANTIGRAVITY_MINOR);
  }
  antigravityMaintenanceNegotiated(): boolean {
    return this.antigravityNegotiated()
      && this.featureNegotiated(wire.PROVIDER_MAINTENANCE_FEATURE, wire.MAINTENANCE_MINOR)
      && this.featureNegotiated(wire.ANTIGRAVITY_MAINTENANCE_FEATURE, wire.ANTIGRAVITY_MAINTENANCE_MINOR);
  }
  antigravityDelegationNegotiated(): boolean {
    return this.antigravityNegotiated() && this.tasksToolsNegotiated()
      && this.featureNegotiated(wire.ANTIGRAVITY_DELEGATION_FEATURE, wire.ANTIGRAVITY_DELEGATION_MINOR);
  }
  antigravityAutoNegotiated(): boolean {
    return this.antigravityNegotiated()
      && this.featureNegotiated(wire.PROVIDER_INSTANCES_FEATURE, wire.PROVIDER_INSTANCES_MINOR)
      && this.featureNegotiated(wire.RUNTIME_POLICY_FEATURE, wire.RUNTIME_POLICY_MINOR)
      && this.featureNegotiated(wire.ANTIGRAVITY_AUTO_FEATURE, wire.ANTIGRAVITY_AUTO_MINOR);
  }
  antigravityQuestionsNegotiated(): boolean {
    return this.antigravityNegotiated()
      && this.featureNegotiated(wire.ANTIGRAVITY_QUESTIONS_FEATURE, wire.ANTIGRAVITY_QUESTIONS_MINOR);
  }
  antigravityAccessNegotiated(): boolean {
    return this.antigravitySignInNegotiated() && this.cliSignInNegotiated()
      && this.featureNegotiated(wire.ANTIGRAVITY_ACCESS_FEATURE, wire.ANTIGRAVITY_ACCESS_MINOR);
  }
  antigravityEnterpriseNegotiated(): boolean {
    return this.antigravityAccessNegotiated()
      && this.featureNegotiated(wire.ANTIGRAVITY_ENTERPRISE_FEATURE, wire.ANTIGRAVITY_ENTERPRISE_MINOR);
  }
  copilotAgentsNegotiated(): boolean {
    return this.copilotNegotiated() && this.modelsV2Negotiated()
      && this.featureNegotiated(wire.COPILOT_AGENTS_FEATURE, wire.COPILOT_AGENTS_MINOR);
  }
  copilotContextWindowNegotiated(): boolean {
    return this.copilotNegotiated() && this.modelsV2Negotiated()
      && this.featureNegotiated(wire.COPILOT_CONTEXT_WINDOW_FEATURE, wire.COPILOT_CONTEXT_WINDOW_MINOR);
  }
  copilotTokenNegotiated(): boolean {
    return this.copilotNegotiated() && this.cliSignInNegotiated()
      && this.featureNegotiated(wire.COPILOT_TOKEN_FEATURE, wire.COPILOT_TOKEN_MINOR);
  }
  cliSignInNegotiated(): boolean {
    return this.featureNegotiated(wire.PROVIDER_INSTANCES_FEATURE, wire.PROVIDER_ACCOUNTS_MINOR)
      && this.featureNegotiated(wire.PROVIDER_ACTIONS_FEATURE, wire.PROVIDER_MANAGEMENT_MINOR)
      && this.featureNegotiated(wire.PROVIDER_MANAGEMENT_FEATURE, wire.PROVIDER_MANAGEMENT_MINOR)
      && this.featureNegotiated(wire.CLI_SIGN_IN_FEATURE, wire.CLI_SIGN_IN_MINOR);
  }
  nativeInstallNegotiated(): boolean {
    return this.featureNegotiated(wire.PROVIDER_INSTANCES_FEATURE, wire.PROVIDER_ACCOUNTS_MINOR)
      && this.featureNegotiated(wire.PROVIDER_INSTALL_FEATURE, wire.PROVIDER_ACCOUNTS_MINOR)
      && this.featureNegotiated(wire.NATIVE_INSTALL_FEATURE, wire.NATIVE_INSTALL_MINOR);
  }
  antigravitySignInNegotiated(): boolean {
    return this.antigravityNegotiated()
      && this.featureNegotiated(wire.PROVIDER_MANAGEMENT_FEATURE, wire.PROVIDER_MANAGEMENT_MINOR)
      && this.featureNegotiated(wire.ANTIGRAVITY_SIGN_IN_FEATURE, wire.ANTIGRAVITY_SIGN_IN_MINOR);
  }
  usageSelectionNegotiated(): boolean {
    return this.featureNegotiated(wire.PROVIDER_USAGE_FEATURE, wire.PROVIDER_USAGE_MINOR)
      && this.featureNegotiated(wire.USAGE_SELECTION_FEATURE, wire.USAGE_SELECTION_MINOR);
  }
  copilotCliHistoryNegotiated(): boolean {
    return this.usageSelectionNegotiated() && this.copilotParityNegotiated()
      && this.featureNegotiated(wire.COPILOT_CLI_HISTORY_FEATURE, wire.COPILOT_CLI_HISTORY_MINOR);
  }

  workflowPullRequestsNegotiated(): boolean {
    return this.workflowsNegotiated() && this.featureNegotiated(wire.WORKFLOW_PULL_REQUESTS_FEATURE, wire.WORKFLOW_PULL_REQUESTS_MINOR);
  }

  workflowStoreNegotiated(): boolean {
    return this.workflowsNegotiated() && this.featureNegotiated(wire.WORKFLOW_STORE_FEATURE, wire.WORKFLOW_STORE_MINOR);
  }

  workflowSignalsNegotiated(): boolean {
    return this.workflowsNegotiated() && this.featureNegotiated(wire.WORKFLOW_SIGNALS_FEATURE, wire.WORKFLOW_SIGNALS_MINOR);
  }

  workflowsNegotiated(): boolean {
    return this.featureNegotiated(wire.WORKFLOWS_FEATURE, wire.WORKFLOWS_MINOR);
  }
  detachedPromptNegotiated(): boolean {
    return this.featureNegotiated(wire.DETACHED_PROMPT_FEATURE, wire.DETACHED_PROMPT_MINOR);
  }
  settleConsentsNegotiated(): boolean {
    return this.featureNegotiated(wire.SETTLE_CONSENTS_FEATURE, wire.SETTLE_CONSENTS_MINOR);
  }
  guestShareChangesNegotiated(): boolean {
    return this.featureNegotiated(wire.GUEST_SHARE_STATUS_FEATURE, wire.GUEST_SHARE_STATUS_MINOR)
      && this.featureNegotiated(wire.GUEST_SHARE_CHANGES_FEATURE, wire.GUEST_SHARE_CHANGES_MINOR);
  }
  /** Whether a thread can be shared, its guest answered and every share watched on this connection. */
  guestSharingNegotiated(): boolean {
    return this.guestShareChangesNegotiated() && this.featureNegotiated(wire.GUEST_SHARING_FEATURE, wire.GUEST_SHARING_MINOR);
  }
  guestQueuedCancelNegotiated(): boolean {
    return this.guestSharingNegotiated()
      && this.featureNegotiated(wire.GUEST_QUEUED_CANCEL_FEATURE, wire.GUEST_QUEUED_CANCEL_MINOR);
  }
  guestAttachmentsNegotiated(): boolean {
    return this.guestSharingNegotiated()
      && this.featureNegotiated(wire.GUEST_ATTACHMENTS_FEATURE, wire.GUEST_ATTACHMENTS_MINOR);
  }
  relayNegotiated(): boolean {
    return this.featureNegotiated(wire.RELAY_FEATURE, wire.RELAY_MINOR);
  }

  guestRelayNegotiated(): boolean {
    return this.featureNegotiated(wire.GUEST_RELAY_FEATURE, wire.GUEST_RELAY_MINOR);
  }
  pairingLookupNegotiated(): boolean {
    return this.featureNegotiated(wire.PAIRING_LOOKUP_FEATURE, wire.PAIRING_LOOKUP_MINOR);
  }
  peerLinkAccessNegotiated(): boolean {
    return this.featureNegotiated(wire.PEER_LINK_ACCESS_FEATURE, wire.PEER_LINK_ACCESS_MINOR);
  }
  environmentIconNegotiated(): boolean {
    return this.featureNegotiated(wire.ENVIRONMENT_ICON_FEATURE, wire.ENVIRONMENT_ICON_MINOR);
  }
  outsideAgentsNegotiated(): boolean {
    return this.featureNegotiated(wire.OUTSIDE_AGENTS_FEATURE, wire.OUTSIDE_AGENTS_MINOR);
  }

  directRoutesNegotiated(): boolean {
    return this.featureNegotiated(wire.DIRECT_ROUTES_FEATURE, wire.DIRECT_ROUTES_MINOR);
  }
  hostResourcesNegotiated(): boolean {
    return this.featureNegotiated(wire.HOST_RESOURCES_FEATURE, wire.HOST_RESOURCES_MINOR);
  }
  projectGroupsNegotiated(): boolean {
    return this.featureNegotiated(wire.PROJECT_GROUPS_FEATURE, wire.PROJECT_GROUPS_MINOR);
  }
  pullRequestRoutingNegotiated(): boolean {
    return this.featureNegotiated(wire.PULL_REQUEST_MANAGEMENT_FEATURE, wire.PULL_REQUEST_MANAGEMENT_MINOR)
      && this.featureNegotiated(wire.PULL_REQUEST_ROUTING_FEATURE, wire.PULL_REQUEST_ROUTING_MINOR);
  }
  limitRecoveryNegotiated(): boolean {
    return this.featureNegotiated(wire.LIMIT_RECOVERY_FEATURE, wire.LIMIT_RECOVERY_MINOR);
  }
  shellStateNegotiated(): boolean {
    return this.featureNegotiated(wire.SHELL_STATE_FEATURE, wire.SHELL_STATE_MINOR);
  }
  questionRestartRecoveryNegotiated(): boolean {
    return this.featureNegotiated(wire.QUESTION_RESTART_RECOVERY_FEATURE, wire.QUESTION_RESTART_RECOVERY_MINOR);
  }
  rootSessionApprovalsNegotiated(): boolean {
    return this.featureNegotiated(wire.ROOT_SESSION_APPROVALS_FEATURE, wire.ROOT_SESSION_APPROVALS_MINOR);
  }
  async answerRootApprovalForSession(
    command: string,
    approval: Pick<Extract<Command, { type: "answer" }>, "thread" | "request" | "session_epoch">,
  ): Promise<Receipt> {
    const reply = await this.call({
      type: "submit",
      command: { id: command, command: { ...approval, type: "answer", decision: "accept", for_session: true } },
    });
    if (reply.type !== "submitted" || reply.receipt.command !== command) throw new Error("Expected the root approval receipt");
    return reply.receipt;
  }
  projectsScratchNegotiated(): boolean {
    return this.featureNegotiated(wire.PROJECTS_SCRATCH_FEATURE, wire.PROJECTS_SCRATCH_MINOR);
  }
  environmentNameNegotiated(): boolean {
    return this.featureNegotiated(wire.ENVIRONMENT_NAME_FEATURE, wire.ENVIRONMENT_NAME_MINOR);
  }
  pairingTicketsNegotiated(): boolean {
    return this.featureNegotiated(wire.PAIRING_TICKETS_FEATURE, wire.PAIRING_TICKETS_MINOR);
  }
  /** Whether peer-link calls may be sent on this connection. */
  peerLinksNegotiated(): boolean {
    return this.featureNegotiated(wire.PEER_LINKS_FEATURE, wire.PEER_LINKS_MINOR);
  }
  /** Devices can offer action grants. Only linked daemons may use them. */
  peerThreadActionsNegotiated(): boolean {
    return this.featureNegotiated(wire.PEER_THREAD_ACTIONS_FEATURE, wire.PEER_THREAD_ACTIONS_MINOR);
  }
  /** Whether Welcome carries the daemon's `core_schema` and `core_head`. */
  storeSchemaNegotiated(): boolean {
    return this.featureNegotiated(wire.STORE_SCHEMA_FEATURE, wire.STORE_SCHEMA_MINOR);
  }
  /** Whether desktop update reviews and receipts are negotiated. */
  desktopUpdatesNegotiated(): boolean {
    return this.featureNegotiated(wire.DESKTOP_UPDATES_FEATURE, wire.DESKTOP_UPDATES_MINOR);
  }
  /** Whether daemon update calls may be sent on this connection. */
  daemonUpdatesNegotiated(): boolean {
    return this.featureNegotiated(wire.DAEMON_UPDATE_FEATURE, wire.DAEMON_UPDATE_MINOR);
  }
  /** Whether repository lookup and publish may be sent on this connection. */
  sourceControlRepositoriesNegotiated(): boolean {
    return this.featureNegotiated(wire.SOURCE_CONTROL_REPOSITORIES_FEATURE, wire.SOURCE_CONTROL_REPOSITORIES_MINOR);
  }
  /** Whether `move_thread_workspace` may be sent on this connection. */
  workspaceMoveNegotiated(): boolean {
    return this.featureNegotiated(wire.CONVERSATIONS_WORKSPACE_MOVE_FEATURE, wire.CONVERSATIONS_WORKSPACE_MOVE_MINOR)
      && this.featureNegotiated(wire.PROJECT_LIFECYCLE_FEATURE, wire.PROJECT_LIFECYCLE_MINOR);
  }
  /** Whether context usage may carry Claude's `auto_compact_threshold`; it rides on turn usage. */
  autoCompactThresholdNegotiated(): boolean {
    return this.featureNegotiated(wire.AUTO_COMPACT_THRESHOLD_FEATURE, wire.AUTO_COMPACT_THRESHOLD_MINOR)
      && this.featureNegotiated(wire.TURN_USAGE_FEATURE, wire.TURN_USAGE_MINOR);
  }
  runningSubagentCountNegotiated(): boolean {
    return this.featureNegotiated(wire.RUNNING_SUBAGENT_COUNT_FEATURE, wire.RUNNING_SUBAGENT_COUNT_MINOR);
  }
  installStateDetailsNegotiated(): boolean {
    return this.featureNegotiated(wire.INSTALL_STATE_DETAILS_FEATURE, wire.INSTALL_STATE_DETAILS_MINOR);
  }
  projectSettingsNegotiated(): boolean {
    return this.featureNegotiated(wire.PROJECT_SETTINGS_FEATURE, wire.PROJECT_SETTINGS_MINOR);
  }
  terminalClearNegotiated(): boolean {
    return this.featureNegotiated(wire.TERMINAL_CLEAR_FEATURE, wire.TERMINAL_CLEAR_MINOR);
  }
  terminalTeardownV2Negotiated(): boolean {
    return this.featureNegotiated(wire.TERMINAL_TEARDOWN_V2_FEATURE, wire.TERMINAL_TEARDOWN_V2_MINOR);
  }
  worktreeReadToolsNegotiated(): boolean {
    return this.featureNegotiated(wire.WORKTREE_READ_TOOLS_FEATURE, wire.WORKTREE_READ_TOOLS_MINOR);
  }

  worktreeLayoutNegotiated(): boolean {
    return this.featureNegotiated(wire.WORKTREE_LAYOUT_FEATURE, wire.WORKTREE_LAYOUT_MINOR);
  }

  layoutCommands(project: string): Promise<WorktreeLayoutCommand[]> {
    return this.readLayoutCommandReply({ type: "layout_commands", project });
  }

  approveLayoutCommands(project: string, approvals: readonly WorktreeLayoutCommandApproval[]): Promise<WorktreeLayoutCommand[]> {
    return this.readLayoutCommandReply({ type: "approve_layout_commands", project, approvals: [...approvals] });
  }

  private async readLayoutCommandReply(
    call: Extract<WorkspaceCall, { type: "layout_commands" | "approve_layout_commands" }>,
  ): Promise<WorktreeLayoutCommand[]> {
    const reply = await this.call({ type: "workspace", call });
    if (reply.type !== "workspace" || reply.reply.type !== "layout_commands") {
      throw new Error("Expected worktree layout commands reply");
    }
    return reply.reply.commands;
  }
  pullRequestAgentToolsNegotiated(): boolean {
    return this.featureNegotiated(wire.PULL_REQUEST_AGENT_TOOLS_FEATURE, wire.PULL_REQUEST_AGENT_TOOLS_MINOR);
  }

  pullRequestAgentWriteToolsNegotiated(): boolean {
    return this.featureNegotiated(wire.PULL_REQUEST_AGENT_WRITE_TOOLS_FEATURE, wire.PULL_REQUEST_AGENT_WRITE_TOOLS_MINOR);
  }

  issueAgentToolsNegotiated(): boolean {
    return this.featureNegotiated(wire.ISSUE_AGENT_TOOLS_FEATURE, wire.ISSUE_AGENT_TOOLS_MINOR);
  }

  previewAutomationNegotiated(): boolean {
    return this.featureNegotiated(wire.PREVIEW_AUTOMATION_FEATURE, wire.PREVIEW_AUTOMATION_MINOR);
  }
  scheduleWebhooksNegotiated(): boolean {
    return this.featureNegotiated(wire.SCHEDULES_FEATURE, wire.SCHEDULES_MINOR)
      && this.featureNegotiated(wire.SCHEDULE_WEBHOOKS_FEATURE, wire.SCHEDULE_WEBHOOKS_MINOR);
  }

  scheduleAgentToolsNegotiated(): boolean {
    return this.welcome.features.includes(wire.SCHEDULES_FEATURE)
      && this.featureNegotiated(wire.SCHEDULES_AGENT_TOOLS_FEATURE, wire.SCHEDULES_AGENT_TOOLS_MINOR);
  }

  secretRequestsNegotiated(): boolean {
    return this.featureNegotiated(wire.SECRET_REQUESTS_FEATURE, wire.SECRET_REQUESTS_MINOR);
  }

  /** Sends once. Read secretRequestStatus after a lost reply. */
  async secretAnswer(request: Omit<Extract<Call, { type: "secret_answer" }>, "type">): Promise<SecretRequestStatus> {
    const reply = await this.call({ ...request, type: "secret_answer" });
    if (reply.type !== "secret_answered") throw new Error("Unexpected secret answer reply");
    return reply.status;
  }

  async secretRequestStatus(request: Omit<Extract<Call, { type: "secret_request_status" }>, "type">): Promise<SecretRequestStatus> {
    const reply = await this.call({ ...request, type: "secret_request_status" });
    if (reply.type !== "secret_request_status") throw new Error("Unexpected secret request status reply");
    return reply.status;
  }

  htmlRenderNegotiated(): boolean {
    return this.featureNegotiated(wire.HTML_RENDER_FEATURE, wire.HTML_RENDER_MINOR);
  }

  turnItemDetailsNegotiated(): boolean {
    return this.featureNegotiated(wire.TURN_ITEM_DETAILS_FEATURE, wire.TURN_ITEM_DETAILS_MINOR);
  }

  providerHistoryNegotiated(): boolean {
    return this.featureNegotiated(wire.PROVIDER_HISTORY_FEATURE, wire.PROVIDER_HISTORY_MINOR);
  }

  async readHtmlRender(request: HtmlRenderReadRequest): Promise<HtmlRenderChunk> {
    const reply = await this.call({ type: "read_html_render", request });
    if (reply.type !== "html_render") throw new Error("Expected an HTML render chunk");
    return reply.chunk;
  }

  async ensureScratchProject() {
    const reply = await this.call({ type: "ensure_scratch_project" });
    if (reply.type !== "scratch_project") throw new Error("Expected a scratch project");
    return reply;
  }
  async createScratchThreadFolder(request: Omit<Extract<Call, { type: "create_scratch_thread_folder" }>, "type">) {
    const reply = await this.call({ ...request, type: "create_scratch_thread_folder" });
    if (reply.type !== "scratch_thread_folder") throw new Error("Expected a scratch thread folder");
    return reply;
  }

  async projectFavicon(project: string, refresh = false) {
    const reply = await this.call({ type: "project_favicon_read", project, ...(refresh ? { refresh } : {}) });
    if (reply.type !== "project_favicon") throw new Error("Expected project favicon");
    return reply.favicon ?? null;
  }
  async terminalClear(terminal: string, command: string): Promise<Receipt> {
    const reply = await this.call({ type: "terminal_clear", terminal, command });
    if (reply.type !== "submitted" || reply.receipt.command !== command) throw new Error("Expected terminal clear receipt");
    return reply.receipt;
  }
  async terminalRecheckCleanup(terminal: string) {
    const reply = await this.call({ type: "terminal_recheck_cleanup", terminal });
    if (reply.type !== "terminal_cleanup_rechecked") throw new Error("Expected terminal cleanup result");
    return reply.result;
  }
  threadFamilyNegotiated(): boolean {
    return Math.min(wire.SDK_PROTOCOL_MINOR, this.welcome.protocol.minor) >= wire.THREAD_FAMILY_MINOR
      && this.supported.has(wire.THREAD_FAMILY_FEATURE)
      && this.welcome.features.includes(wire.THREAD_FAMILY_FEATURE);
  }
  async threadFamily(request: ThreadFamilyRequest): Promise<ThreadFamilyPage> {
    const reply = await this.call({ ...request, type: "thread_family" });
    if (reply.type !== "thread_family") throw new Error("Expected thread family page");
    return reply.page;
  }
  async worktreeThreads(request: WorktreeThreadsRequest): Promise<WorktreeThreadsPage> {
    const reply = await this.call({ ...request, type: "worktree_threads" });
    if (reply.type !== "worktree_threads") throw new Error("Expected worktree threads page");
    return reply.page;
  }
  retainedSessionNegotiated(): boolean {
    return Math.min(wire.SDK_PROTOCOL_MINOR, this.welcome.protocol.minor) >= wire.RETAINED_SESSION_MINOR
      && this.supported.has(wire.RETAINED_SESSION_FEATURE)
      && this.welcome.features.includes(wire.RETAINED_SESSION_FEATURE);
  }
  async closeRetainedSession(thread: ThreadId): Promise<boolean> {
    const reply = await this.call({ type: "close_retained_session", thread });
    if (reply.type !== "retained_session_closed") throw new Error("Expected retained session close reply");
    return reply.closed;
  }
  gitTextGenerationNegotiated(): boolean {
    return Math.min(wire.SDK_PROTOCOL_MINOR, this.welcome.protocol.minor) >= wire.GIT_TEXT_GENERATION_MINOR
      && this.supported.has(wire.GIT_TEXT_GENERATION_FEATURE)
      && this.welcome.features.includes(wire.GIT_TEXT_GENERATION_FEATURE);
  }
  workspaceFilesNegotiated(): boolean {
    return Math.min(wire.SDK_PROTOCOL_MINOR, this.welcome.protocol.minor) >= wire.WORKSPACE_FILES_MINOR
      && this.supported.has(wire.WORKSPACE_FILES_FEATURE)
      && this.welcome.features.includes(wire.WORKSPACE_FILES_FEATURE);
  }
  workspaceFilesGuardedNegotiated(): boolean {
    return this.workspaceFilesNegotiated()
      && Math.min(wire.SDK_PROTOCOL_MINOR, this.welcome.protocol.minor) >= wire.WORKSPACE_FILES_GUARDED_MINOR
      && this.supported.has(wire.WORKSPACE_FILES_GUARDED_FEATURE)
      && this.welcome.features.includes(wire.WORKSPACE_FILES_GUARDED_FEATURE);
  }
  workspaceFilesGuardedAvailable(): boolean {
    return this.workspaceFilesGuardedNegotiated()
      && this.welcome.permissions?.includes("source_control.write") === true;
  }
  workspaceReviewNegotiated(): boolean {
    return Math.min(wire.SDK_PROTOCOL_MINOR, this.welcome.protocol.minor) >= wire.WORKSPACE_REVIEW_MINOR
      && this.supported.has(wire.WORKSPACE_REVIEW_FEATURE)
      && this.welcome.features.includes(wire.WORKSPACE_REVIEW_FEATURE);
  }
  branchWorkingTreeNegotiated(): boolean {
    return this.workspaceReviewNegotiated()
      && Math.min(wire.SDK_PROTOCOL_MINOR, this.welcome.protocol.minor) >= wire.BRANCH_WORKING_TREE_MINOR
      && this.supported.has(wire.BRANCH_WORKING_TREE_FEATURE)
      && this.welcome.features.includes(wire.BRANCH_WORKING_TREE_FEATURE);
  }
  reviewFileGroupsNegotiated(): boolean {
    return this.workspaceReviewNegotiated() && this.featureNegotiated(wire.REVIEW_FILE_GROUPS_FEATURE, wire.REVIEW_FILE_GROUPS_MINOR);
  }
  modelsV2Negotiated(): boolean {
    return this.welcome.protocol.minor >= wire.MODELS_V2_MINOR
      && this.supported.has(wire.MODELS_V2_FEATURE)
      && this.welcome.features.includes(wire.MODELS_V2_FEATURE);
  }
  statusReplayNegotiated(): boolean {
    return this.welcome.protocol.minor >= wire.STATUS_REPLAY_MINOR
      && this.supported.has(wire.STATUS_REPLAY_FEATURE)
      && this.welcome.features.includes(wire.STATUS_REPLAY_FEATURE);
  }
  projectRepositoriesNegotiated(): boolean {
    return this.welcome.protocol.minor >= wire.PROJECT_REPOSITORIES_MINOR
      && this.supported.has(wire.PROJECT_REPOSITORIES_FEATURE)
      && this.welcome.features.includes(wire.PROJECT_REPOSITORIES_FEATURE);
  }
  issuesNegotiated(): boolean {
    return this.welcome.protocol.minor >= wire.ISSUES_MINOR &&
      this.supported.has(wire.ISSUES_FEATURE) && this.welcome.features.includes(wire.ISSUES_FEATURE);
  }
  issuesStandaloneNegotiated(): boolean {
    return this.issuesNegotiated() && this.featureNegotiated(wire.ISSUES_STANDALONE_FEATURE, wire.ISSUES_STANDALONE_MINOR);
  }
  issuesGitHostsNegotiated(): boolean {
    return this.issuesNegotiated() && this.featureNegotiated(wire.ISSUES_GIT_HOSTS_FEATURE, wire.ISSUES_GIT_HOSTS_MINOR);
  }
  issuesJiraNegotiated(): boolean {
    return this.issuesStandaloneNegotiated() && this.featureNegotiated(wire.ISSUES_JIRA_FEATURE, wire.ISSUES_JIRA_MINOR);
  }
  localServersNegotiated(): boolean {
    return Math.min(this.welcome.protocol.minor, wire.SDK_PROTOCOL_MINOR) >= wire.LOCAL_SERVERS_MINOR &&
      this.supported.has(wire.LOCAL_SERVERS_FEATURE) && this.welcome.features.includes(wire.LOCAL_SERVERS_FEATURE);
  }
  pullRequestWatchWakesNegotiated(): boolean {
    return this.welcome.protocol.minor >= wire.PULL_REQUEST_WATCH_WAKE_MINOR &&
      this.supported.has(wire.PULL_REQUEST_WATCH_WAKE_FEATURE) && this.welcome.features.includes(wire.PULL_REQUEST_WATCH_WAKE_FEATURE);
  }
  pullRequestWatchDetailsNegotiated(): boolean {
    return Math.min(this.welcome.protocol.minor, wire.SDK_PROTOCOL_MINOR) >= wire.PULL_REQUEST_WATCH_DETAILS_MINOR &&
      this.supported.has(wire.PULL_REQUEST_WATCH_DETAILS_FEATURE) && this.welcome.features.includes(wire.PULL_REQUEST_WATCH_DETAILS_FEATURE);
  }
  pullRequestLinkCreatedSourceNegotiated(): boolean {
    return this.featureNegotiated(
      wire.PULL_REQUEST_LINK_CREATED_SOURCE_FEATURE,
      wire.PULL_REQUEST_LINK_CREATED_SOURCE_MINOR,
    );
  }
  observabilityNegotiated(): boolean {
    return this.featureNegotiated(wire.OBSERVABILITY_FEATURE, wire.OBSERVABILITY_MINOR);
  }
  pullRequestLinkStackSourceNegotiated(): boolean {
    return this.featureNegotiated(
      wire.PULL_REQUEST_LINK_STACK_SOURCE_FEATURE,
      wire.PULL_REQUEST_LINK_STACK_SOURCE_MINOR,
    );
  }
  /** gupd grants local tasks only when the client declares both features. */
  tasksLocalNegotiated(): boolean {
    return [wire.TASKS_LOCAL_FEATURE, wire.TASKS_LATEST_RUN_FEATURE].every((feature) =>
      this.supported.has(feature) && this.welcome.features.includes(feature));
  }
  tasksToolsNegotiated(): boolean {
    return this.supported.has(wire.TASKS_TOOLS_FEATURE) && this.welcome.features.includes(wire.TASKS_TOOLS_FEATURE);
  }
  threadToolsNegotiated(): boolean {
    return this.welcome.protocol.minor >= wire.THREAD_TOOLS_MINOR &&
      this.supported.has(wire.THREAD_TOOLS_FEATURE) && this.welcome.features.includes(wire.THREAD_TOOLS_FEATURE);
  }
  threadReadToolsNegotiated(): boolean {
    return this.welcome.protocol.minor >= wire.THREAD_READ_TOOLS_MINOR &&
      this.supported.has(wire.THREAD_READ_TOOLS_FEATURE) && this.welcome.features.includes(wire.THREAD_READ_TOOLS_FEATURE);
  }
  tasksTargetsNegotiated(): boolean {
    return this.supported.has(wire.TASKS_TARGETS_FEATURE) && this.welcome.features.includes(wire.TASKS_TARGETS_FEATURE);
  }
  /** gupd grants native permission rules only on top of targets. */
  tasksTargetsNativeNegotiated(): boolean {
    return this.tasksTargetsNegotiated() &&
      this.supported.has(wire.TASKS_TARGETS_NATIVE_FEATURE) && this.welcome.features.includes(wire.TASKS_TARGETS_NATIVE_FEATURE);
  }
  tasksWakeNegotiated(): boolean {
    return this.welcome.protocol.minor >= wire.TASKS_WAKE_MINOR &&
      this.supported.has(wire.TASKS_WAKE_FEATURE) && this.welcome.features.includes(wire.TASKS_WAKE_FEATURE);
  }
  /** gupd sends wake cohorts only on top of tasks.wake.v1. */
  tasksWakeCohortsNegotiated(): boolean {
    return this.tasksWakeNegotiated() && this.welcome.protocol.minor >= wire.TASKS_WAKE_COHORTS_MINOR &&
      this.supported.has(wire.TASKS_WAKE_COHORTS_FEATURE) && this.welcome.features.includes(wire.TASKS_WAKE_COHORTS_FEATURE);
  }
  providerStartupPhaseNegotiated(): boolean {
    return this.welcome.protocol.minor >= wire.PROVIDER_STARTUP_PHASE_MINOR
      && this.supported.has(wire.PROVIDER_STARTUP_PHASE_FEATURE)
      && this.welcome.features.includes(wire.PROVIDER_STARTUP_PHASE_FEATURE);
  }
  issueWritesNegotiated(): boolean {
    return this.issuesNegotiated() && this.welcome.protocol.minor >= wire.ISSUE_WRITES_MINOR &&
      this.supported.has(wire.ISSUE_WRITES_FEATURE) && this.welcome.features.includes(wire.ISSUE_WRITES_FEATURE);
  }
  issueWritesAvailable(): boolean {
    return this.issueWritesNegotiated() && this.welcome.permissions?.includes("source_control.write") === true;
  }
  issueCapabilities(): { issues: boolean; issueLinkedThreads: boolean } {
    const negotiated = this.issuesNegotiated();
    return {
      issues: negotiated && this.welcome.permissions?.includes("files.read") === true,
      issueLinkedThreads: negotiated && this.welcome.permissions?.includes("conversations.read") === true,
    };
  }
  mcpSignInNegotiated(): boolean {
    return this.welcome.protocol.minor >= wire.MCP_SIGN_IN_MINOR &&
      this.supported.has(wire.MCP_SIGN_IN_FEATURE) && this.welcome.features.includes(wire.MCP_SIGN_IN_FEATURE);
  }
  mcpSignInUrlNegotiated(): boolean {
    return this.welcome.protocol.minor >= wire.MCP_SIGN_IN_URL_MINOR &&
      this.supported.has(wire.MCP_SIGN_IN_URL_FEATURE) && this.welcome.features.includes(wire.MCP_SIGN_IN_URL_FEATURE);
  }
  static async connect(transport: Transport, options: ConnectionOptions): Promise<GupsClient> {
    return this.connectWithCodec(transport, options, options.codec ?? liteCodec);
  }
  protected static async connectWithCodec(transport: Transport, options: ConnectionOptions, codec: FrameCodec): Promise<GupsClient> {
    const Ctor = this;
    return new Promise((resolve, reject) => {
      const supported = new Set([wire.TEXT_APPEND_FEATURE, runFailureFeature, ...(options.supportedFeatures ?? []), wire.IDENTITY_STRINGS_FEATURE, wire.IDENTITY_STRINGS_V2_FEATURE]);
      if (options.requiredFeatures?.includes(wire.RESTART_CANCEL_REASON_FEATURE)) {
        supported.add(wire.QUEUE_ACTIONS_FEATURE);
        supported.add(wire.RESTART_FOLLOWUP_FEATURE);
      }
      if (supported.has(wire.RESTART_CANCEL_REASON_FEATURE)) {
        supported.add(wire.QUEUE_ACTIONS_FEATURE);
        supported.add(wire.RESTART_FOLLOWUP_FEATURE);
      }
      if (options.requiredFeatures?.includes(wire.PROJECT_CLONES_V2_FEATURE)) supported.add(wire.PROJECT_CLONES_V2_FEATURE);
      if (options.requiredFeatures?.includes(wire.FORK_HISTORY_FEATURE)) supported.add(wire.FORK_HISTORY_FEATURE);
      if (options.requiredFeatures?.includes(wire.PROVIDER_CONTRACTS_V2_FEATURE)) supported.add(wire.PROVIDER_CONTRACTS_V2_FEATURE);
      if (options.requiredFeatures?.includes(wire.GIT_TEXT_GENERATION_FEATURE)) supported.add(wire.GIT_TEXT_GENERATION_FEATURE);
      for (const feature of options.requiredFeatures ?? []) {
        if (optInFeatures.has(feature)) supported.add(feature);
      }
      if (options.requiredFeatures?.includes(wire.ACTIVE_CATALOG_FEATURE)) supported.add(wire.ACTIVE_CATALOG_FEATURE);
      if (supported.has(wire.CATALOG_WATCH_RESUME_FEATURE)) supported.add(wire.GRANTS_SCOPED_FEATURE);
      if (supported.has(wire.AUTO_COMPACT_THRESHOLD_FEATURE) || supported.has(wire.CURRENT_CONTEXT_FEATURE)) {
        supported.add(wire.TURN_USAGE_FEATURE);
      }
      if (options.requiredFeatures?.includes(wire.THREAD_FAMILY_FEATURE)) supported.add(wire.THREAD_FAMILY_FEATURE);
      if (options.requiredFeatures?.includes(wire.RETAINED_SESSION_FEATURE)) supported.add(wire.RETAINED_SESSION_FEATURE);
      if (options.requiredFeatures?.includes(wire.WORKSPACE_FILES_FEATURE)) supported.add(wire.WORKSPACE_FILES_FEATURE);
      if (options.requiredFeatures?.includes(wire.WORKSPACE_FILES_GUARDED_FEATURE)) {
        supported.add(wire.WORKSPACE_FILES_FEATURE);
        supported.add(wire.WORKSPACE_FILES_GUARDED_FEATURE);
      }
      if (supported.has(wire.WORKSPACE_FILES_GUARDED_FEATURE)) {
        supported.add(wire.WORKSPACE_FILES_FEATURE);
        supported.add(wire.ACCESS_PERMISSIONS_FEATURE);
      }
      if (options.requiredFeatures?.includes(wire.WORKSPACE_REVIEW_FEATURE)) supported.add(wire.WORKSPACE_REVIEW_FEATURE);
      if (options.requiredFeatures?.includes(wire.BRANCH_WORKING_TREE_FEATURE)) supported.add(wire.BRANCH_WORKING_TREE_FEATURE);
      if (options.requiredFeatures?.includes(wire.REVIEW_FILE_GROUPS_FEATURE)) supported.add(wire.REVIEW_FILE_GROUPS_FEATURE);
      if (supported.has(wire.BRANCH_WORKING_TREE_FEATURE) || supported.has(wire.REVIEW_FILE_GROUPS_FEATURE)) supported.add(wire.WORKSPACE_REVIEW_FEATURE);
      if (supported.has(wire.PULL_REQUEST_LIST_RANKING_FEATURE)) {
        supported.add(wire.PULL_REQUEST_MANAGEMENT_FEATURE);
        supported.add(wire.PULL_REQUEST_LIFECYCLE_FEATURE);
      }
      if (options.requiredFeatures?.includes(wire.MCP_SIGN_IN_FEATURE)) supported.add(wire.MCP_SIGN_IN_FEATURE);
      if (options.requiredFeatures?.includes(wire.MCP_SIGN_IN_URL_FEATURE)) supported.add(wire.MCP_SIGN_IN_URL_FEATURE);
      if (options.requiredFeatures?.includes(wire.COPILOT_QUESTIONS_FEATURE)) supported.add(wire.COPILOT_QUESTIONS_FEATURE);
      if (options.requiredFeatures?.includes(wire.RUN_FAILURE_CLASSIFICATION_FEATURE)) supported.add(wire.RUN_FAILURE_CLASSIFICATION_FEATURE);
      if (supported.has(wire.COPILOT_QUESTIONS_FEATURE)) supported.add(wire.COPILOT_FEATURE);
      if (supported.has(wire.ISSUES_JIRA_FEATURE)) supported.add(wire.ISSUES_STANDALONE_FEATURE);
      if (supported.has(wire.ISSUE_WRITES_FEATURE) || supported.has(wire.ISSUES_STANDALONE_FEATURE) ||
          supported.has(wire.ISSUES_GIT_HOSTS_FEATURE)) supported.add(wire.ISSUES_FEATURE);
      if (supported.has(wire.ISSUES_FEATURE)) supported.add(wire.ACCESS_PERMISSIONS_FEATURE);
      if (supported.has(wire.MCP_APPS_HOST_FEATURE)) supported.add(wire.MCP_APPS_FEATURE);
      if (supported.has(wire.MCP_APPS_FEATURE) || supported.has(wire.FEEDBACK_FEATURE)) { supported.add(wire.PROVIDER_INSTANCES_FEATURE); supported.add(wire.PROVIDER_ACTIONS_FEATURE); supported.add(wire.INTERACTIVE_FEATURE); }
      let complete = false;
      const stopClose = transport.onClose(reason => { if (!complete) { stopFrame(); reject(new Error(reason)); } });
      const stopFrame = transport.onFrame(raw => {
        try {
          const frame = codec.decodeServer(raw);
          if (complete) throw new Error("Duplicate handshake");
          complete = true; stopFrame(); stopClose();
          if (frame.frame === "incompatible" || frame.frame === "refused") throw new HandshakeError(frame);
          if (frame.frame !== "welcome") throw new Error("Expected welcome");
          if (frame.body.protocol.major !== wire.PROTOCOL_MAJOR) throw new Error("Invalid negotiated protocol");
          const client = new Ctor(transport, frame.body, supported, codec);
          for (const feature of options.requiredFeatures ?? []) {
            const minor = optInFeatures.get(feature);
            if (minor !== undefined && !client.featureNegotiated(feature, minor)) {
              throw new Error(`Invalid negotiated protocol for ${feature}`);
            }
          }
          if (options.requiredFeatures?.includes(wire.GUEST_SHARE_CHANGES_FEATURE) && !client.guestShareChangesNegotiated()) {
            throw new Error("Guest share changes require owner status");
          }
          if (options.requiredFeatures?.includes(wire.GUEST_SHARING_FEATURE) && !client.guestSharingNegotiated()) {
            throw new Error("Guest sharing requires owner changes");
          }
          if (options.requiredFeatures?.includes(wire.GUEST_QUEUED_CANCEL_FEATURE) && !client.guestQueuedCancelNegotiated()) {
            throw new Error("Guest queued cancel requires guest sharing");
          }
          if (options.requiredFeatures?.includes(wire.GUEST_ATTACHMENTS_FEATURE) && !client.guestAttachmentsNegotiated()) {
            throw new Error("Guest attachments require guest sharing");
          }
          if ((options.requiredFeatures?.includes(wire.ISSUES_STANDALONE_FEATURE) && !client.issuesStandaloneNegotiated()) ||
              (options.requiredFeatures?.includes(wire.ISSUES_GIT_HOSTS_FEATURE) && !client.issuesGitHostsNegotiated()) ||
              (options.requiredFeatures?.includes(wire.ISSUES_JIRA_FEATURE) && !client.issuesJiraNegotiated())) {
            throw new Error("Issue tracker features require negotiated issues");
          }
          if (options.requiredFeatures?.includes(wire.AUTO_COMPACT_THRESHOLD_FEATURE) && !client.autoCompactThresholdNegotiated()) {
            throw new Error(`Invalid negotiated protocol for ${wire.AUTO_COMPACT_THRESHOLD_FEATURE}`);
          }
          if (options.requiredFeatures?.includes(wire.GIT_TEXT_GENERATION_FEATURE) && !client.gitTextGenerationNegotiated()) {
            throw gitTextGenerationMissing();
          }
          if (options.requiredFeatures?.includes(wire.THREAD_FAMILY_FEATURE) && !client.threadFamilyNegotiated()) {
            throw threadFamilyMissing();
          }
          if (options.requiredFeatures?.includes(wire.ANTIGRAVITY_DELEGATION_FEATURE) && !client.antigravityDelegationNegotiated()) {
            throw new Error("Antigravity delegation requires negotiated Antigravity and task tools");
          }
          if (options.requiredFeatures?.includes(wire.ANTIGRAVITY_AUTO_FEATURE) && !client.antigravityAutoNegotiated()) {
            throw new Error("Antigravity Auto requires negotiated runtime policy and provider instances");
          }
          if (options.requiredFeatures?.includes(wire.COPILOT_ASSISTED_PERMISSIONS_FEATURE) && !client.copilotAssistedPermissionsNegotiated()) {
            throw new Error("Invalid negotiated copilot assisted permissions");
          }
          if (options.requiredFeatures?.includes(wire.ENVIRONMENT_THEME_SYNTAX_FEATURE) && !client.environmentThemeSyntaxNegotiated()) {
            throw new Error("Theme syntax colors require negotiated environment themes");
          }
          if ((options.requiredFeatures ?? []).some(f => !frame.body.features.includes(f))) throw new Error("Invalid negotiated protocol");
          if (options.requiredFeatures?.includes(wire.RUN_FAILURE_CLASSIFICATION_FEATURE) && !client.runFailureClassificationNegotiated()) throw new Error("Invalid negotiated run failure classification");
          if (options.requiredFeatures?.includes(wire.RETAINED_SESSION_FEATURE) && !client.retainedSessionNegotiated()) {
            throw new Error("Invalid negotiated retained session protocol");
          }
          if (options.requiredFeatures?.includes(wire.WORKSPACE_FILES_FEATURE) && !client.workspaceFilesNegotiated()) {
            throw new Error("Invalid negotiated workspace files");
          }
          if (options.requiredFeatures?.includes(wire.WORKSPACE_FILES_GUARDED_FEATURE) && !client.workspaceFilesGuardedNegotiated()) {
            throw new Error("Invalid negotiated guarded workspace file edits");
          }
          if (options.requiredFeatures?.includes(wire.WORKSPACE_REVIEW_FEATURE) && !client.workspaceReviewNegotiated()) {
            throw new Error("Invalid negotiated workspace review");
          }
          if (options.requiredFeatures?.includes(wire.BRANCH_WORKING_TREE_FEATURE) && !client.branchWorkingTreeNegotiated()) {
            throw new Error("Invalid negotiated branch working tree review");
          }
          if (options.requiredFeatures?.includes(wire.REVIEW_FILE_GROUPS_FEATURE) && !client.reviewFileGroupsNegotiated()) {
            throw new Error("Invalid negotiated review file groups");
          }
          if (options.requiredFeatures?.includes(wire.PULL_REQUEST_LIST_RANKING_FEATURE) && !client.pullRequestListRankingNegotiated()) {
            throw new Error("Pull request list ranking requires paged pull request lists");
          }
          if (options.requiredFeatures?.includes(wire.PROVIDER_CONTRACTS_V2_FEATURE) && !client.providerContractsV2Negotiated()) {
            throw new Error("Invalid negotiated provider contracts");
          }
          if (options.requiredFeatures?.includes(wire.PROJECT_CLONES_V2_FEATURE) && !client.projectClonesV2Negotiated()) {
            throw new Error("Invalid negotiated project clones v2");
          }
          if (options.requiredFeatures?.includes(wire.FORK_HISTORY_FEATURE) && !client.forkHistoryNegotiated()) {
            throw new Error("Invalid negotiated fork history");
          }
          if (options.requiredFeatures?.includes(wire.ACTIVE_CATALOG_FEATURE) && !client.activeCatalogNegotiated()) {
            throw new Error("Invalid negotiated active catalog");
          }
          client.removers = [transport.onFrame(raw => client.receive(raw)), transport.onClose(reason => client.fail(new Error(reason)))];
          resolve(client);
        } catch (error) { stopFrame(); stopClose(); void closeAfterFailure(transport); reject(error); }
      });
      const hello: Hello = { protocol: { major: wire.PROTOCOL_MAJOR, minor: wire.SDK_PROTOCOL_MINOR }, client: options.client, required_features: options.requiredFeatures ?? [], supported_features: [...supported] };
      if (supported.has(wire.PRODUCT_TELEMETRY_CLIENT_FEATURE) && options.clientTelemetry !== undefined) {
        hello.client_telemetry = options.clientTelemetry;
      }
      transport.send({ frame: "hello", body: hello }).catch(error => { stopFrame(); stopClose(); void closeAfterFailure(transport); reject(error); });
    });
  }
  private async send(frame: ClientFrame) {
    if (this.closed) throw new Error("Connection closed");
    this.codec.checkClient(frame);
    if (new TextEncoder().encode(JSON.stringify(frame)).byteLength > this.welcome.max_request_bytes) throw new Error("Request exceeds negotiated limit");
    await this.transport.send(frame);
  }
  /** The checks `send` makes, run synchronously for one request before it is registered. */
  private preflight(frame: ClientFrame): RequestNotSentError | undefined {
    if (this.closed) return new RequestNotSentError("Connection closed");
    try {
      this.codec.checkClient(frame);
      if (new TextEncoder().encode(JSON.stringify(frame)).byteLength > this.welcome.max_request_bytes) {
        return new RequestNotSentError("Request exceeds negotiated limit");
      }
    } catch (error) {
      return new RequestNotSentError(error instanceof Error ? error.message : String(error));
    }
    return undefined;
  }
  async readTurnItemDetail(request: Omit<Extract<Call, { type: "read_turn_item_detail" }>, "type">): Promise<TurnItemDetail> {
    const reply = await this.call({ ...request, type: "read_turn_item_detail" });
    if (reply.type !== "turn_item_detail") throw new Error("Unexpected turn item detail reply");
    return reply.detail;
  }
  async reportProductTelemetry(event: ClientTelemetryEvent): Promise<void> {
    const reply = await this.call({ type: "report_product_telemetry", event });
    if (reply.type !== "product_telemetry_reported") throw new Error("Unexpected product telemetry reply");
  }
  private ticketPermissionFeature(permission: Permission): [string, number] | undefined {
    switch (permission) {
      case "workflows.read":
      case "workflows.answer":
      case "workflows.manage":
      case "workflows.invoke":
        return [wire.WORKFLOWS_FEATURE, wire.WORKFLOWS_MINOR];
      case "providers.manage":
        return [wire.PROVIDER_MANAGEMENT_FEATURE, wire.PROVIDER_MANAGEMENT_MINOR];
      case "diagnostics.read":
        if (this.observabilityNegotiated() || this.featureNegotiated(wire.USAGE_LIMIT_SOURCES_FEATURE, wire.USAGE_LIMIT_SOURCES_MINOR)) return;
        return [wire.PROVIDER_USAGE_FEATURE, wire.PROVIDER_USAGE_MINOR];
      case "daemon.update":
        return [wire.DAEMON_UPDATE_FEATURE, wire.DAEMON_UPDATE_MINOR];
      case "threads.share":
        return [wire.GUEST_SHARING_FEATURE, wire.GUEST_SHARING_MINOR];
      case "schedules.manage":
        if (this.pullRequestWatchWakesNegotiated() || this.scheduleAgentToolsNegotiated()) return;
        return [wire.SCHEDULES_FEATURE, wire.SCHEDULES_MINOR];
    }
  }
  private optInCallError(call: Call): RemoteError | undefined {
    if (!this.previewAutomationNegotiated() && (call.type === "preview_host_attach"
      || call.type === "preview_host_respond" || requiresExecutionFlag(call, "browser_tools"))) {
      return missingCapability(wire.PREVIEW_AUTOMATION_FEATURE, wire.PREVIEW_AUTOMATION_MINOR);
    }
    const command = callCommand(call);
    if (command?.type === "save_schedule" && command.draft.trigger.kind === "webhook"
      && !this.scheduleWebhooksNegotiated()) {
      return missingCapability(wire.SCHEDULE_WEBHOOKS_FEATURE, wire.SCHEDULE_WEBHOOKS_MINOR);
    }
    if (command && "expected_binding" in command && command.expected_binding != null && !this.turnBindingNegotiated()) {
      return missingCapability(wire.TURN_BINDING_FEATURE, wire.TURN_BINDING_MINOR);
    }
    if (call.type === "workflows") {
      const request = call.request;
      const action = request.type === "apply" && request.mutation.action.type;
      if ((request.type === "store" || action === "write_store") && !this.workflowStoreNegotiated()) {
        return missingCapability(wire.WORKFLOW_STORE_FEATURE, wire.WORKFLOW_STORE_MINOR);
      }
      if ((request.type === "signals" || action === "send_signal" || action === "withdraw_signal") && !this.workflowSignalsNegotiated()) {
        return missingCapability(wire.WORKFLOW_SIGNALS_FEATURE, wire.WORKFLOW_SIGNALS_MINOR);
      }
    }
    if (call.type === "provider_usage_history" && call.providers != null) {
      if (!this.usageSelectionNegotiated()) return missingCapability(wire.USAGE_SELECTION_FEATURE, wire.USAGE_SELECTION_MINOR);
      if (call.providers.includes("copilot") && !this.copilotParityNegotiated()) {
        return missingCapability(wire.COPILOT_PARITY_FEATURE, wire.COPILOT_PARITY_MINOR);
      }
    }
    if (!this.antigravityNegotiated() && callNamesAntigravity(call)) {
      return missingCapability(wire.ANTIGRAVITY_FEATURE, wire.ANTIGRAVITY_MINOR);
    }
    if ((call.type === "provider_maintenance" || call.type === "update_provider")
      && call.provider === "antigravity" && !this.antigravityMaintenanceNegotiated()) {
      return missingCapability(wire.ANTIGRAVITY_MAINTENANCE_FEATURE, wire.ANTIGRAVITY_MAINTENANCE_MINOR);
    }
    if (!this.antigravityDelegationNegotiated() && requiresAntigravityDelegation(call)) {
      return missingCapability(wire.ANTIGRAVITY_DELEGATION_FEATURE, wire.ANTIGRAVITY_DELEGATION_MINOR);
    }
    if (!this.antigravityAutoNegotiated() && requiresAuto(call, "antigravity")) {
      return missingCapability(wire.ANTIGRAVITY_AUTO_FEATURE, wire.ANTIGRAVITY_AUTO_MINOR);
    }
    if (!this.antigravityQuestionsNegotiated() && requiresExecutionFlag(call, "antigravity_questions")) {
      return missingCapability(wire.ANTIGRAVITY_QUESTIONS_FEATURE, wire.ANTIGRAVITY_QUESTIONS_MINOR);
    }
    if ((call.type === "plan_provider_install" || call.type === "start_provider_install" || call.type === "remove_provider_installation")
      && (call.binding.continuation.kind === "antigravity" || call.binding.continuation.kind === "claude")
      && !this.nativeInstallNegotiated()) {
      return missingCapability(wire.NATIVE_INSTALL_FEATURE, wire.NATIVE_INSTALL_MINOR);
    }
    const plan = call.type === "provider_action_plan" ? call
      : call.type === "submit" && command?.type === "provider_action" ? command.plan : null;
    if (call.type === "provider_cli_prepare" && (call.target.binding.continuation.kind === "antigravity" ||
        call.method.startsWith("antigravity_")) && !this.antigravityAccessNegotiated()) {
      return missingCapability(wire.ANTIGRAVITY_ACCESS_FEATURE, wire.ANTIGRAVITY_ACCESS_MINOR);
    }
    if (call.type === "provider_cli_prepare" && call.method === "antigravity_enterprise_project"
      && !this.antigravityEnterpriseNegotiated()) {
      return missingCapability(wire.ANTIGRAVITY_ENTERPRISE_FEATURE, wire.ANTIGRAVITY_ENTERPRISE_MINOR);
    }
    if (!this.copilotAgentsNegotiated() && requiresSelectionOption(call, "copilot_agent")) {
      return missingCapability(wire.COPILOT_AGENTS_FEATURE, wire.COPILOT_AGENTS_MINOR);
    }
    if (!this.copilotContextWindowNegotiated() && requiresCopilotContextWindow(call)) {
      return missingCapability(wire.COPILOT_CONTEXT_WINDOW_FEATURE, wire.COPILOT_CONTEXT_WINDOW_MINOR);
    }
    const removeCopilotToken = plan?.observed.target.binding.continuation.kind === "copilot" &&
      plan.action.kind === "remove_saved_method" && plan.action.profile == null;
    if (((call.type === "provider_cli_prepare" && call.method === "copilot_token") || removeCopilotToken)
        && !this.copilotTokenNegotiated()) {
      return missingCapability(wire.COPILOT_TOKEN_FEATURE, wire.COPILOT_TOKEN_MINOR);
    }
    if ((call.type === "provider_cli_prepare" || call.type === "provider_cli_respond") && !this.cliSignInNegotiated()) {
      return missingCapability(wire.CLI_SIGN_IN_FEATURE, wire.CLI_SIGN_IN_MINOR);
    }
    const signIn = call.type === "provider_auth_prepare" ? call.target
      : plan && (plan.action.kind.startsWith("auth_") || plan.action.kind === "remove_saved_method") ? plan.observed.target : null;
    if (signIn?.binding.continuation.kind === "antigravity" && !this.antigravitySignInNegotiated()) {
      return missingCapability(wire.ANTIGRAVITY_SIGN_IN_FEATURE, wire.ANTIGRAVITY_SIGN_IN_MINOR);
    }
    const feature = requiresExecutionFlag(call, "secret_requests") && !this.secretRequestsNegotiated()
      ? wire.SECRET_REQUESTS_FEATURE
      : requiresQuestionRestartRecovery(call) && !this.questionRestartRecoveryNegotiated()
      ? wire.QUESTION_RESTART_RECOVERY_FEATURE
      : requiresSelectionOption(call, "service_tier") && !this.serviceTierNegotiated()
      ? wire.SERVICE_TIER_FEATURE
      : requiresExecutionFlag(call, "html_render") && !this.htmlRenderNegotiated()
      ? wire.HTML_RENDER_FEATURE
      : requiresExecutionFlag(call, "worktree_reads") && !this.worktreeReadToolsNegotiated()
        ? wire.WORKTREE_READ_TOOLS_FEATURE
        : requiresExecutionFlag(call, "pull_request_reads") && !this.pullRequestAgentToolsNegotiated()
          ? wire.PULL_REQUEST_AGENT_TOOLS_FEATURE
          : requiresExecutionFlag(call, "pull_request_writes") && !this.pullRequestAgentWriteToolsNegotiated()
            ? wire.PULL_REQUEST_AGENT_WRITE_TOOLS_FEATURE
            : requiresExecutionFlag(call, "issue_tools") && !this.issueAgentToolsNegotiated()
              ? wire.ISSUE_AGENT_TOOLS_FEATURE
              : requiresExecutionFlag(call, "schedule_tools") && !this.scheduleAgentToolsNegotiated()
                ? wire.SCHEDULES_AGENT_TOOLS_FEATURE
                : requiresExecutionFlag(call, "workflow_tools") && !this.workflowsNegotiated()
                  ? wire.WORKFLOWS_FEATURE
                  : optInFeature(call);
    const minor = feature === undefined ? undefined : optInFeatures.get(feature);
    const negotiated = feature === wire.GUEST_SHARE_CHANGES_FEATURE
      ? this.guestShareChangesNegotiated()
      : feature === wire.GUEST_SHARING_FEATURE
      ? this.guestSharingNegotiated()
      : feature === wire.GUEST_QUEUED_CANCEL_FEATURE
      ? this.guestQueuedCancelNegotiated()
      : feature === wire.GUEST_ATTACHMENTS_FEATURE
      ? this.guestAttachmentsNegotiated()
      : feature === wire.ISSUES_JIRA_FEATURE
      ? this.issuesJiraNegotiated()
      : feature === wire.COPILOT_ASSISTED_PERMISSIONS_FEATURE
        ? this.copilotAssistedPermissionsNegotiated()
        : feature === wire.ENVIRONMENT_THEME_SYNTAX_FEATURE
          ? this.environmentThemeSyntaxNegotiated()
          : feature === wire.SCHEDULES_AGENT_TOOLS_FEATURE
            ? this.scheduleAgentToolsNegotiated()
            : feature !== undefined && minor !== undefined && this.featureNegotiated(feature, minor);
    if (feature !== undefined && minor !== undefined && !negotiated) return missingCapability(feature, minor);
    if (requiresPullRequestRouting(call) && !this.featureNegotiated(wire.PULL_REQUEST_ROUTING_FEATURE, wire.PULL_REQUEST_ROUTING_MINOR)) {
      return missingCapability(wire.PULL_REQUEST_ROUTING_FEATURE, wire.PULL_REQUEST_ROUTING_MINOR);
    }
    if (requiresPullRequestRouting(call) && !this.pullRequestRoutingNegotiated()) {
      return missingCapability(wire.PULL_REQUEST_MANAGEMENT_FEATURE, wire.PULL_REQUEST_MANAGEMENT_MINOR);
    }
    if (call.type === "create_peer_link" && !this.peerLinksNegotiated()) {
      return missingCapability(wire.PEER_LINKS_FEATURE, wire.PEER_LINKS_MINOR);
    }
    if (call.type === "peer_link_ticket") {
      return new RemoteError({ code: "forbidden", message: "Only a linked daemon can request a peer link ticket" });
    }
    if (call.type === "peer_thread_action") {
      return new RemoteError({ code: "forbidden", message: "Only a linked daemon can perform peer thread actions" });
    }
    if (call.type === "create_pairing_ticket" || call.type === "create_peer_link_ticket") {
      for (const permission of call.permissions) {
        const required = this.ticketPermissionFeature(permission);
        if (required && !this.featureNegotiated(...required)) return missingCapability(...required);
      }
    }
  }
  call(call: StreamingCall): Subscription;
  /**
   * Issues a unary protocol call.
   *
   * Passing an `AbortSignal` cancels waiting when aborted:
   * - Before send: rejects with `AbortError` without writing to the transport.
   * - In flight: stops waiting immediately and absorbs a late reply or error. Wire cancellation
   *   follows a successful send, except for receipt-backed `submit` and `workspace.edit_file`.
   * - A dispatched edit rejects with `FileEditOutcomeUnknownError`. Reconcile by file write
   *   receipt before deciding again. For `submit`, reconcile by command receipt.
   */
  call(call: UnaryCall, signal?: AbortSignal): Promise<Reply>;
  call(call: Call, signal?: AbortSignal): Promise<Reply> | Subscription {
    if (signal?.aborted) return Promise.reject(abortReason(signal));
    if (call.type === "preview_host_attach" || call.type === "watch_usage_limit_sources" || call.type === "watch_environment_name" || call.type === "watch_environment_machine" || call.type === "watch_access"
      || call.type === "watch_guest_shares" || call.type === "watch_desktop_updates" || call.type === "watch_daemon_update" || call.type === "watch_command_output"
      || (call.type === "workspace" && call.call.type === "watch_thread_issue_sync")) return this.stream(call);
    const optInError = this.optInCallError(call);
    if (optInError) return Promise.reject(optInError);
    if (call.type === "guest_share_status" && (![call.environment, call.epoch, call.thread, call.project].every(canonicalGuestId)
      || (call.exact != null && !canonicalGuestId(call.exact)))) {
      return Promise.reject(new RemoteError({ code: "invalid", message: "Invalid guest share ID" }));
    }
    if (call.type === "guest_attachment_read" || call.type === "guest_attachment_promote") {
      const ids = call.type === "guest_attachment_read"
        ? [call.environment, call.epoch, call.project, call.thread, call.share, call.message, call.attachment]
        : [call.environment, call.epoch, call.project, call.thread, call.share, call.message];
      if (!ids.every(canonicalGuestId) || (call.type === "guest_attachment_read" && (!Number.isSafeInteger(call.offset) || call.offset < 0))) {
        return Promise.reject(new RemoteError({ code: "invalid", message: "Invalid guest attachment request" }));
      }
      if (call.environment !== this.welcome.environment || call.epoch !== this.welcome.store_epoch) {
        return Promise.reject(new RemoteError({ code: "invalid", message: "Guest share context changed" }));
      }
    }
    if (call.type === "guest_share_preview" || call.type === "guest_share_link") {
      const row = call.type === "guest_share_link" ? call.id : call.before;
      if (![call.environment, call.epoch, call.thread, call.project].every(canonicalGuestId) || (row != null && !canonicalGuestId(row))) {
        return Promise.reject(new RemoteError({ code: "invalid", message: "Invalid guest share ID" }));
      }
      if (call.environment !== this.welcome.environment || call.epoch !== this.welcome.store_epoch) {
        return Promise.reject(new RemoteError({ code: "invalid", message: "Guest share context changed" }));
      }
    }
    if (call.type === "guest_share_change" || call.type === "guest_share_receipt") {
      const { environment, epoch, operation, command, thread, id } = call.request;
      if (![environment, epoch, command, thread, id].every(canonicalGuestId)) {
        return Promise.reject(new RemoteError({ code: "invalid", message: "Invalid guest share ID" }));
      }
      if (environment !== this.welcome.environment || (call.type === "guest_share_change" && epoch !== this.welcome.store_epoch)) {
        return Promise.reject(new RemoteError({ code: "invalid", message: "Guest share context changed" }));
      }
      if (operation.type === "answer") {
        if (!canonicalGuestId(operation.message) || (operation.queue != null && !canonicalGuestId(operation.queue))) {
          return Promise.reject(new RemoteError({ code: "invalid", message: "Invalid guest share ID" }));
        }
        if (!operation.accepted && operation.queue != null) {
          return Promise.reject(new RemoteError({ code: "invalid", message: "A dismissed guest message cannot name a queued turn" }));
        }
      }
      if (operation.type === "share") {
        const { expected, terms } = operation;
        if (![terms.from, terms.through?.message].every(id => id == null || canonicalGuestId(id))) {
          return Promise.reject(new RemoteError({ code: "invalid", message: "Invalid guest share ID" }));
        }
        if (!canonicalGuestId(operation.project) || !expected || !validIssued(expected.issued)
          || (expected.current !== null && !canonicalGuestId(expected.current))
          || (expected.current !== null && expected.issued === "0")) {
          return Promise.reject(new RemoteError({ code: "invalid", message: "Invalid guest share observation" }));
        }
      }
    }
    if ((call.type === "thread_family" || call.type === "worktree_threads") && !this.threadFamilyNegotiated()) {
      return Promise.reject(threadFamilyMissing());
    }
    if (call.type === "close_retained_session" && !this.retainedSessionNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Retained sessions were not negotiated on this connection",
        missing_feature: { feature: wire.RETAINED_SESSION_FEATURE, required_minor: wire.RETAINED_SESSION_MINOR },
      }));
    }
    if ((call.type === "submit" || call.type === "history_receipt")
      && call.command.command.type === "fork_thread"
      && (call.command.command.request.side_chat === true || call.command.command.request.after == null)
      && !this.forkHistoryNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Side-chat fork options require negotiated fork history",
        missing_feature: { feature: wire.FORK_HISTORY_FEATURE, required_minor: wire.FORK_HISTORY_MINOR },
      }));
    }
    if ((call.type === "provider_mcp_sign_in_start" || call.type === "provider_mcp_sign_in_complete" ||
        call.type === "provider_mcp_sign_in_cancel") && !this.mcpSignInNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "MCP sign-in was not negotiated",
        missing_feature: { feature: wire.MCP_SIGN_IN_FEATURE, required_minor: wire.MCP_SIGN_IN_MINOR },
      }));
    }
    if (call.type === "provider_mcp_sign_in_url" && !this.mcpSignInUrlNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "MCP sign-in URL read was not negotiated",
        missing_feature: { feature: wire.MCP_SIGN_IN_URL_FEATURE, required_minor: wire.MCP_SIGN_IN_URL_MINOR },
      }));
    }
    if (call.type === "delete_terminal_teardown" && !this.deleteTerminalTeardownNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Delete terminal teardown was not negotiated on this connection",
        missing_feature: { feature: wire.DELETE_TERMINAL_TEARDOWN_FEATURE, required_minor: wire.DELETE_TERMINAL_TEARDOWN_MINOR },
      }));
    }
    // Any command form may carry the profile; a gupd that cannot decode it closes the connection.
    if (!this.threadReadToolsNegotiated()
      && (call.type === "submit" || call.type === "tr" || call.type === "queue_action_receipt" || call.type === "task_status" || call.type === "provider_context_plan"
        || (call.type === "workspace" && call.call.type === "hold_worktree_setup_send"))
      && THREAD_READ_PROFILE.test(JSON.stringify(call))) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Thread read tools capability required on actual connection",
        missing_feature: { feature: wire.THREAD_READ_TOOLS_FEATURE, required_minor: wire.THREAD_READ_TOOLS_MINOR },
      }));
    }
    if (!this.threadToolsNegotiated()
      && (call.type === "submit" || call.type === "tr" || call.type === "queue_action_receipt" || call.type === "task_status" || call.type === "provider_context_plan"
        || (call.type === "workspace" && call.call.type === "hold_worktree_setup_send"))
      && THREAD_TOOLS_PROFILE.test(JSON.stringify(call))) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Thread coordination tools capability required on actual connection",
        missing_feature: { feature: wire.THREAD_TOOLS_FEATURE, required_minor: wire.THREAD_TOOLS_MINOR },
      }));
    }
    if (!this.copilotTaskToolsNegotiated()
      && (call.type === "submit" || (call.type === "workspace" && call.call.type === "hold_worktree_setup_send"))
      && copilotTaskTools(call)) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Copilot task tools capability required on actual connection",
        missing_feature: { feature: wire.COPILOT_TASK_TOOLS_FEATURE, required_minor: wire.COPILOT_TASK_TOOLS_MINOR },
      }));
    }
    if (call.type === "ssh_preflight" || call.type === "ssh_hosts" || call.type === "ssh_resolve_target") {
      const error = this.sshOnboardingError();
      if (error) return Promise.reject(error);
    }
    if (call.type === "background_page" && call.pending && !this.backgroundRowsNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Pending background work was not negotiated",
        missing_feature: { feature: wire.BACKGROUND_ROWS_FEATURE, required_minor: wire.BACKGROUND_ROWS_MINOR },
      }));
    }
    const needsChildControlsV2 = (call.type === "background_page" && call.after?.section === "child_stops")
      || (call.type === "submit" && call.command.command.type === "answer_child_approval"
        && call.command.command.decision === "accept_for_session");
    if (needsChildControlsV2 && !this.subagentControlsV2Negotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Session-scoped child approvals and Stop discovery require child controls v2",
        missing_feature: { feature: wire.SUBAGENT_CONTROLS_V2_FEATURE, required_minor: wire.SUBAGENT_CONTROLS_V2_MINOR },
      }));
    }
    if (call.type === "submit" && call.command.command.type === "answer_child_approval" && !this.subagentControlsNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Parent-routed child approvals require the child controls feature",
        missing_feature: { feature: wire.SUBAGENT_CONTROLS_FEATURE, required_minor: wire.SUBAGENT_CONTROLS_MINOR },
      }));
    }
    if (call.type === "submit" && ["update_project", "delete_project", "adopt_project_folder", "move_thread_workspace"].includes(call.command.command.type) && (this.welcome.protocol.minor < wire.PROJECT_LIFECYCLE_MINOR || !this.supported.has(wire.PROJECT_LIFECYCLE_FEATURE) || !this.welcome.features.includes(wire.PROJECT_LIFECYCLE_FEATURE))) return Promise.reject(new RemoteError({ code: "invalid", message: "Project lifecycle negotiation required", missing_feature: { feature: wire.PROJECT_LIFECYCLE_FEATURE, required_minor: wire.PROJECT_LIFECYCLE_MINOR } }));
    const projectUpdate = call.type === "submit" && call.command.command.type === "update_project"
      ? call.command.command.update : undefined;
    const needsProjectRepositories = (call.type === "workspace"
      && ["list_folders", "scan_folders", "task_folder"].includes(call.call.type))
      || (call.type === "submit" && ["open_project_with_folders", "create_task_folder_conversation",
        "add_task_folder_repository"].includes(call.command.command.type))
      || projectUpdate?.tracked_folders != null
      || (projectUpdate?.track_folders?.length ?? 0) > 0
      || (projectUpdate?.untrack_folders?.length ?? 0) > 0;
    if (needsProjectRepositories && !this.projectRepositoriesNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Project repositories were not negotiated",
        missing_feature: { feature: wire.PROJECT_REPOSITORIES_FEATURE, required_minor: wire.PROJECT_REPOSITORIES_MINOR },
      }));
    }
    const statusCommand = call.type === "submit" && call.command.command.type === "update_conversation_status"
      ? call.command.command : undefined;
    if (statusCommand && statusCommand.expected_revision == null && !this.statusReplayNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Revisionless conversation status requires the status replay capability",
        missing_feature: { feature: wire.STATUS_REPLAY_FEATURE, required_minor: wire.STATUS_REPLAY_MINOR },
      }));
    }
    const statusAction = statusCommand?.action;
    const placedPin = statusAction?.kind === "pin" && statusAction.home_placement != null;
    const keyedMove = statusAction?.kind === "move_home" && statusAction.placement.key != null;
    const regeneratesTitle = call.type === "submit"
      && call.command.command.type === "regenerate_thread_title";
    if (regeneratesTitle && !this.threadTitleRegenerationNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid", message: "Thread title regeneration negotiation required",
        missing_feature: { feature: wire.THREAD_TITLE_REGENERATION_FEATURE, required_minor: wire.THREAD_TITLE_REGENERATION_MINOR },
      }));
    }
    const threadShellCall = call.type === "older_settled_threads" || call.type === "home_thread_group"
      || (call.type === "submit" && call.command.command.type === "set_thread_auto_settle_policy")
      || statusAction?.kind === "mark_unread" || statusAction?.kind === "set_tag"
      || statusAction?.kind === "set_auto_settle" || statusAction?.kind === "regenerate_title"
      || placedPin || keyedMove;
    if (threadShellCall
      && !this.threadShellNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid", message: "Thread shell negotiation required",
        missing_feature: { feature: wire.THREAD_SHELL_FEATURE, required_minor: wire.THREAD_SHELL_MINOR },
      }));
    }
    if ((statusAction?.kind === "move_home" || placedPin) && (this.welcome.protocol.minor < wire.HOME_THREAD_ORDER_MINOR || !this.supported.has(wire.HOME_THREAD_ORDER_FEATURE) || !this.welcome.features.includes(wire.HOME_THREAD_ORDER_FEATURE))) return Promise.reject(new RemoteError({ code: "invalid", message: `Home thread ordering requires ${wire.HOME_THREAD_ORDER_FEATURE} and minor ${wire.HOME_THREAD_ORDER_MINOR}`, missing_feature: { feature: wire.HOME_THREAD_ORDER_FEATURE, required_minor: wire.HOME_THREAD_ORDER_MINOR } }));
    if (((call.type === "terminal_open_thread" && call.stop_on_settle != null)
      || (call.type === "terminal_close" && call.delete_history != null))
      && !this.terminalLifecycleNegotiated()) {
      return Promise.reject(missingTerminalLifecycle());
    }
    if (call.type === "terminal_open_thread" && !this.terminalReplayNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid", message: "Terminal replay was not negotiated on this connection",
        missing_feature: { feature: wire.TERMINAL_REPLAY_FEATURE, required_minor: wire.TERMINAL_REPLAY_MINOR },
      }));
    }
    if (call.type === "watch_loopback_tunnel" || call.type === "watch_port_forward_leases") return this.stream(call);
    if (requiresLoopbackTunnel(call) && !this.loopbackTunnelNegotiated()) return Promise.reject(missingLoopbackTunnel());
    if (call.type === "workspace" && call.call.type === "local_servers" && !this.localServersNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: `Local server discovery requires ${wire.LOCAL_SERVERS_FEATURE} and minor ${wire.LOCAL_SERVERS_MINOR}`,
        missing_feature: { feature: wire.LOCAL_SERVERS_FEATURE, required_minor: wire.LOCAL_SERVERS_MINOR },
      }));
    }
    if (call.type === "watch_document" || call.type === "watch_resource_telemetry" || call.type === "watch_environment_themes") return this.stream(call);
    if (call.type === "read_environment_theme_background" && !this.environmentThemesNegotiated()) return Promise.reject(missingEnvironmentThemes());
    if ((call.type === "publish_environment_theme" || call.type === "set_environment_default_theme") &&
        !this.environmentThemePublishNegotiated()) return Promise.reject(missingEnvironmentThemePublish());
    if (call.type.startsWith("source_control_") && !isSourceControlRepositoryCall(call) && (this.welcome.protocol.minor < wire.SOURCE_CONTROL_ACCOUNTS_MINOR || !this.supported.has(wire.SOURCE_CONTROL_ACCOUNTS_FEATURE) || !this.welcome.features.includes(wire.SOURCE_CONTROL_ACCOUNTS_FEATURE))) return Promise.reject(new RemoteError({ code: "unavailable", message: "Source-control accounts were not negotiated", missing_feature: { feature: wire.SOURCE_CONTROL_ACCOUNTS_FEATURE, required_minor: wire.SOURCE_CONTROL_ACCOUNTS_MINOR } }));
    if (call.type === "document_read" || call.type === "document_write") this.requireDocuments();
    if (call.type === "watch" || call.type === "watch_terminals" || call.type === "terminal_attach" || call.type === "watch_prompt_suggestion" || call.type === "watch_startup_phase" || (call.type === "workspace" && (call.call.type === "watch" || call.call.type === "watch_projects" || call.call.type === "watch_project_clone" || call.call.type === "watch_project_clones"))) return this.stream(call);
    if ((call.type === "native_goal" || call.type === "content_terminals") && (this.welcome.protocol.minor < wire.STREAMING_MINOR || ![wire.PROVIDER_INSTANCES_FEATURE, wire.STREAMING_FEATURE].every(f => this.welcome.features.includes(f)))) return Promise.reject(new Error("Streaming feature negotiation required"));
    if (call.type === "provider_usage_pricing" && (this.welcome.protocol.minor < wire.PRICING_MINOR || !this.supported.has(wire.USAGE_PRICING_FEATURE) || !this.welcome.features.includes(wire.USAGE_PRICING_FEATURE))) return Promise.reject(new RemoteError({ code: "invalid", message: `Usage pricing requires ${wire.USAGE_PRICING_FEATURE} and minor ${wire.PRICING_MINOR}`, missing_feature: { feature: wire.USAGE_PRICING_FEATURE, required_minor: wire.PRICING_MINOR } }));
    if (call.type === "provider_install_state" && (this.welcome.protocol.minor < wire.INSTALL_STATE_MINOR || !this.supported.has(wire.INSTALL_STATE_FEATURE) || !this.welcome.features.includes(wire.INSTALL_STATE_FEATURE))) return Promise.reject(new RemoteError({ code: "invalid", message: `Provider install state requires ${wire.INSTALL_STATE_FEATURE} and minor ${wire.INSTALL_STATE_MINOR}`, missing_feature: { feature: wire.INSTALL_STATE_FEATURE, required_minor: wire.INSTALL_STATE_MINOR } }));
    if (call.type === "provider_usage_history" && (this.welcome.protocol.minor < wire.PROVIDER_USAGE_MINOR || !this.supported.has(wire.PROVIDER_USAGE_FEATURE) || !this.welcome.features.includes(wire.PROVIDER_USAGE_FEATURE))) return Promise.reject(new Error("Historical usage feature negotiation required"));
    if (call.type === "resource_telemetry" || call.type === "resource_telemetry_history") { try { this.requireTelemetry(); } catch (error) { return Promise.reject(error); } }
    const queueCommand = call.type === "submit" ? call.command.command : call.type === "tr" ? call.e[1] : null;
    if (queueCommand?.type === "cancel_clone" && !this.projectClonesV2Negotiated()) {
      const { observed } = queueCommand;
      if (observed.started_at_ms != null || observed.ended_at_ms != null || observed.progress?.detail != null) {
        return Promise.reject(projectClonesV2Missing());
      }
    }
    const exactStart = ((queueCommand?.type === "create_worktree_conversation"
      || queueCommand?.type === "create_linked_worktree_conversation") && queueCommand.binding != null)
      || (call.type === "workspace" && call.call.type === "create_linked_worktree_conversation" && call.call.binding != null)
      || (queueCommand?.type === "save_schedule"
        && queueCommand.draft.target.kind === "new_conversation"
        && queueCommand.draft.target.binding != null);
    if (call.type === "provider_runtime_mode_limits" && !this.providerRuntimeModeLimitsNegotiated()) {
      return Promise.reject(new RemoteError({ code: "invalid", message: "Runtime mode limits capability required",
        missing_feature: { feature: wire.PROVIDER_RUNTIME_MODE_LIMITS_FEATURE, required_minor: wire.PROVIDER_RUNTIME_MODE_LIMITS_MINOR } }));
    }
    if ((call.type === "provider_launch_arguments" || call.type === "update_provider_launch_arguments")
      && !this.providerLaunchArgumentsNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Provider launch arguments capability required on actual connection",
        missing_feature: { feature: wire.PROVIDER_LAUNCH_ARGUMENTS_FEATURE, required_minor: wire.PROVIDER_LAUNCH_ARGUMENTS_MINOR },
      }));
    }
    if (call.type === "update_provider_instance" && call.binding.instance === call.binding.continuation.kind
      && !this.builtinProviderSwitchNegotiated()) {
      return Promise.reject(missingCapability(wire.BUILTIN_PROVIDER_SWITCH_FEATURE, wire.BUILTIN_PROVIDER_SWITCH_MINOR));
    }
    const instanceCall = call.type === "provider_instance_check" || call.type === "provider_instance_state"
      || call.type === "create_provider_instance" || call.type === "update_provider_instance"
      || call.type === "remove_provider_instance";
    const installCall = call.type === "plan_provider_install" || call.type === "start_provider_install"
      || call.type === "provider_install_operation" || call.type === "cancel_provider_install"
      || call.type === "remove_provider_installation";
    const accountsFeature = exactStart ? wire.PROVIDER_START_BINDINGS_FEATURE
      : instanceCall ? wire.PROVIDER_INSTANCE_MANAGEMENT_FEATURE : installCall ? wire.PROVIDER_INSTALL_FEATURE : undefined;
    if (accountsFeature && (this.welcome.protocol.minor < wire.PROVIDER_ACCOUNTS_MINOR
      || ![accountsFeature, wire.PROVIDER_INSTANCES_FEATURE].every(feature =>
        this.supported.has(feature) && this.welcome.features.includes(feature)))) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Provider accounts capability required on actual connection",
        missing_feature: { feature: accountsFeature, required_minor: wire.PROVIDER_ACCOUNTS_MINOR },
      }));
    }
    if ((queueCommand?.type === "edit_queued" || queueCommand?.type === "edit_queued_context")
      && queueCommand.model_selection != null
      && (this.welcome.protocol.minor < wire.QUEUE_EDIT_MODEL_MINOR
        || !this.supported.has(wire.QUEUE_EDIT_MODEL_FEATURE)
        || !this.welcome.features.includes(wire.QUEUE_EDIT_MODEL_FEATURE))) {
      return Promise.reject(new RemoteError({
        code: "unavailable",
        message: "Queued model editing was not negotiated on this connection",
        missing_feature: { feature: wire.QUEUE_EDIT_MODEL_FEATURE, required_minor: wire.QUEUE_EDIT_MODEL_MINOR },
      }));
    }
    if (queueCommand?.type === "steer" && queueCommand.model_selection != null
      && (this.welcome.protocol.minor < wire.STEER_DISPOSITION_MINOR
        || ![wire.STEER_FEATURE, wire.STEER_MODEL_SELECTION_FEATURE].every(feature =>
          this.supported.has(feature) && this.welcome.features.includes(feature)))) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Steer model selection capability required",
        missing_feature: { feature: wire.STEER_MODEL_SELECTION_FEATURE, required_minor: wire.STEER_DISPOSITION_MINOR },
      }));
    }
    const restartFollowup = queueCommand?.type === "acknowledge_restart_cleanup"
      || (call.type === "queue_action_receipt" && call.command.command.type === "acknowledge_restart_cleanup")
      || (call.type === "workspace" && call.call.type === "message_file_context");
    if (restartFollowup && !this.restartFollowupNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Restart follow-up capability required",
        missing_feature: { feature: wire.RESTART_FOLLOWUP_FEATURE, required_minor: wire.RESTART_FOLLOWUP_MINOR },
      }));
    }
    const queueAction = call.type === "restart_operation" || call.type === "queue_action_receipt" || (queueCommand !== null && ["promote_queued_turn", "start_queued_turn", "restart_turn", "acknowledge_restart_cleanup"].includes(queueCommand.type));
    if (queueAction && (this.welcome.protocol.minor < wire.QUEUE_ACTIONS_MINOR || !this.supported.has(wire.QUEUE_ACTIONS_FEATURE) || !this.welcome.features.includes(wire.QUEUE_ACTIONS_FEATURE))) {
      const message = `Queue actions feature and minor ${wire.QUEUE_ACTIONS_MINOR} required`;
      return Promise.reject(restartFollowup
        ? new RemoteError({ code: "unavailable", message, missing_feature: { feature: wire.QUEUE_ACTIONS_FEATURE, required_minor: wire.QUEUE_ACTIONS_MINOR } })
        : new Error(message));
    }
    if (queueCommand?.type === "steer" && queueCommand.context != null && !this.steerContextNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Steer context capability required",
        missing_feature: { feature: wire.STEER_CONTEXT_FEATURE, required_minor: wire.STEER_CONTEXT_MINOR },
      }));
    }
    if (queueCommand !== null && fileContextOf(queueCommand)?.reply != null && !this.replyContextNegotiated()) return Promise.reject(new RemoteError({ code: "invalid", message: `Reply context requires ${wire.REPLY_CONTEXT_FEATURE} and minor ${wire.REPLY_CONTEXT_MINOR}`, missing_feature: { feature: wire.REPLY_CONTEXT_FEATURE, required_minor: wire.REPLY_CONTEXT_MINOR } }));
    const copilotMaintenance = call.type === "provider_maintenance" && call.provider === "copilot" && !this.providerContractsV2Negotiated();
    if ((copilotMaintenance || (queueCommand !== null && requiresCopilotParity(queueCommand))) && !this.copilotParityNegotiated()) {
      return Promise.reject(new RemoteError({ code: "invalid", message: `Copilot parity requires ${wire.COPILOT_PARITY_FEATURE} and minor ${wire.COPILOT_PARITY_MINOR}`, missing_feature: { feature: wire.COPILOT_PARITY_FEATURE, required_minor: wire.COPILOT_PARITY_MINOR } }));
    }
    if (queueCommand?.type === "continue_run" && !this.continueRunNegotiated()) return Promise.reject(new RemoteError({ code: "invalid", message: `Run continuation requires ${wire.CONTINUE_RUN_FEATURE} and minor ${wire.CONTINUE_RUN_MINOR}`, missing_feature: { feature: wire.CONTINUE_RUN_FEATURE, required_minor: wire.CONTINUE_RUN_MINOR } }));
    if (call.type === "workspace" && call.call.type === "generate_git_text" && !this.gitTextGenerationNegotiated()) {
      return Promise.reject(gitTextGenerationMissing());
    }
    if (call.type === "workspace" && isWorkspaceReview(call.call) && !this.workspaceReviewNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Workspace review was not negotiated on this connection",
        missing_feature: { feature: wire.WORKSPACE_REVIEW_FEATURE, required_minor: wire.WORKSPACE_REVIEW_MINOR },
      }));
    }
    if (call.type === "workspace"
      && ((call.call.type === "review_diff_preview"
        && (call.call.source_kind === "branch-working-tree" || call.call.file?.source_kind === "branch-working-tree"
          || call.call.files?.some(file => file.source_kind === "branch-working-tree")))
        || (call.call.type === "review_diff_file_contents" && call.call.source_kind === "branch-working-tree"))
      && !this.branchWorkingTreeNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Branch working tree review was not negotiated on this connection",
        missing_feature: { feature: wire.BRANCH_WORKING_TREE_FEATURE, required_minor: wire.BRANCH_WORKING_TREE_MINOR },
      }));
    }
    if (call.type === "workspace" && call.call.type === "review_diff_preview"
      && call.call.files != null && !this.reviewFileGroupsNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Review file groups were not negotiated on this connection",
        missing_feature: { feature: wire.REVIEW_FILE_GROUPS_FEATURE, required_minor: wire.REVIEW_FILE_GROUPS_MINOR },
      }));
    }
    if (call.type === "workspace"
      && ["edit_file", "file_write_receipt"].includes(call.call.type)
      && !this.workspaceFilesGuardedNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Guarded workspace file edits were not negotiated on this connection",
        missing_feature: { feature: wire.WORKSPACE_FILES_GUARDED_FEATURE, required_minor: wire.WORKSPACE_FILES_GUARDED_MINOR },
      }));
    }
    if (call.type === "workspace"
      && ["read_file", "read_file_range", "write_file", "file_metadata", "list_ignored_files"].includes(call.call.type)
      && !this.workspaceFilesNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Workspace files were not negotiated on this connection",
        missing_feature: { feature: wire.WORKSPACE_FILES_FEATURE, required_minor: wire.WORKSPACE_FILES_MINOR },
      }));
    }
    if (call.type === "workspace"
      && (call.call.type === "hold_worktree_setup_send" || call.call.type === "held_worktree_turn")
      && !this.worktreeSetupControlsV2Negotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Held worktree setup turns were not negotiated",
        missing_feature: { feature: wire.WORKTREE_SETUP_CONTROLS_V2_FEATURE, required_minor: wire.WORKTREE_SETUP_CONTROLS_V2_MINOR },
      }));
    }
    if (call.type === "workspace"
      && (call.call.type === "retry_worktree_setup" || call.call.type === "cancel_worktree_setup")
      && !this.worktreeSetupControlsNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Worktree setup controls were not negotiated",
        missing_feature: { feature: wire.WORKTREE_SETUP_CONTROLS_FEATURE, required_minor: wire.WORKTREE_SETUP_CONTROLS_MINOR },
      }));
    }
    if (requiresWorktreeSetupRecord(call) && !this.worktreeSetupRecordNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Worktree setup was not negotiated on this connection",
        missing_feature: { feature: wire.WORKTREE_SETUP_RECORD_FEATURE, required_minor: wire.WORKTREE_SETUP_RECORD_MINOR },
      }));
    }
    if (requiresWorktreeOptions(call, this.projectsScratchNegotiated()) && !this.worktreeOptionsNegotiated()) {
      return Promise.reject(worktreeOptionsMissing());
    }
    if (call.type === "workspace") {
      const error = this.projectOnboardingError(call.call);
      if (error) return Promise.reject(error);
    }
    const writeAction = call.type === "submit" && call.command.command.type === "write_pull_request"
      ? call.command.command.request.action
      : undefined;
    if (writeAction?.kind === "submit_review" && writeAction.expected_head != null && !this.pullRequestReviewHeadGuardNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid", message: "Pull request review head guard was not negotiated",
        missing_feature: { feature: wire.PULL_REQUEST_REVIEW_HEAD_GUARD_FEATURE, required_minor: wire.PULL_REQUEST_REVIEW_HEAD_GUARD_MINOR },
      }));
    }
    const pullRequestComments = (call.type === "workspace" && call.call.type === "pull_request_detail"
      && call.call.comments_after != null)
      || writeAction?.kind === "add_comment"
      || (writeAction?.kind === "update_pull_request" && writeAction.maintainer_can_modify != null);
    if (pullRequestComments && !this.pullRequestCommentsNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid", message: "Pull request comments were not negotiated",
        missing_feature: { feature: wire.PULL_REQUEST_COMMENTS_FEATURE, required_minor: wire.PULL_REQUEST_COMMENTS_MINOR },
      }));
    }
    const pullRequestEdit = writeAction?.kind === "update_pull_request" || writeAction?.kind === "update_comment";
    if (pullRequestEdit && !this.pullRequestEditsNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid", message: "Pull request edits were not negotiated",
        missing_feature: { feature: wire.PULL_REQUEST_EDITS_FEATURE, required_minor: wire.PULL_REQUEST_EDITS_MINOR },
      }));
    }
    const pullRequestInteraction = (call.type === "workspace" && [
      "pull_request_files_viewed", "pull_request_stack", "pull_request_write_operation", "set_pull_request_watch", "pull_request_watch_state",
    ].includes(call.call.type)) || (call.type === "submit" && call.command.command.type === "write_pull_request");
    if (pullRequestInteraction && !this.pullRequestInteractionNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid", message: "Pull request interactions were not negotiated",
        missing_feature: { feature: wire.PULL_REQUEST_INTERACTION_FEATURE, required_minor: wire.PULL_REQUEST_INTERACTION_MINOR },
      }));
    }
    const pullRequestLifecycle = (call.type === "workspace" && (call.call.type === "pull_request_viewer"
      || (call.call.type === "pull_request_list" && call.call.cursor != null)))
      || (call.type === "submit" && ["unlink_pull_request", "change_pull_request", "clear_pull_request_claim"].includes(call.command.command.type));
    if (pullRequestLifecycle && !this.pullRequestLifecycleNegotiated()) {
      return Promise.reject(new RemoteError({ code: "invalid", message: "Pull request lifecycle was not negotiated", missing_feature: { feature: wire.PULL_REQUEST_LIFECYCLE_FEATURE, required_minor: wire.PULL_REQUEST_LIFECYCLE_MINOR } }));
    }
    const reviewContextCommand = call.type === "queue_action_receipt" ? call.command.command : queueCommand;
    const pullRequestReview = (call.type === "workspace" && [
      "pull_request_files", "pull_request_file_patch", "pull_request_diff_file_contents", "pull_request_review_threads", "pull_request_review_comments", "pull_request_review_operation",
    ].includes(call.call.type)) || reviewContextCommand?.type === "mutate_pull_request_review"
      || (reviewContextCommand !== null && (fileContextOf(reviewContextCommand)?.review_comments?.length ?? 0) > 0);
    if (pullRequestReview && !this.pullRequestReviewNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Pull request review was not negotiated",
        missing_feature: { feature: wire.PULL_REQUEST_REVIEW_FEATURE, required_minor: wire.PULL_REQUEST_REVIEW_MINOR },
      }));
    }
    const issueCall = (call.type === "workspace" && call.call.type.startsWith("issue_")) ||
      (call.type === "submit" && ["link_thread_issue", "unlink_thread_issue"].includes(call.command.command.type));
    if (issueCall && !this.issuesNegotiated()) {
      return Promise.reject(new RemoteError({ code: "invalid", message: "Issues were not negotiated",
        missing_feature: { feature: wire.ISSUES_FEATURE, required_minor: wire.ISSUES_MINOR } }));
    }
    if (call.type === "workspace" &&
      ["issue_create", "issue_comment", "issue_update", "issue_set_state", "issue_react", "issue_write_receipt"]
        .includes(call.call.type) && !this.issueWritesNegotiated()) {
      return Promise.reject(new RemoteError({ code: "invalid", message: "Issue writes were not negotiated",
        missing_feature: { feature: wire.ISSUE_WRITES_FEATURE, required_minor: wire.ISSUE_WRITES_MINOR } }));
    }
    const pullRequestManagement = (call.type === "workspace" && ["pull_request_list", "pull_request_detail", "pull_request_links", "pull_request_management_operation"].includes(call.call.type))
      || (call.type === "submit" && ["attach_pull_request", "merge_pull_request"].includes(call.command.command.type));
    if (pullRequestManagement && (this.welcome.protocol.minor < wire.PULL_REQUEST_MANAGEMENT_MINOR || !this.supported.has(wire.PULL_REQUEST_MANAGEMENT_FEATURE) || !this.welcome.features.includes(wire.PULL_REQUEST_MANAGEMENT_FEATURE))) {
      return Promise.reject(new RemoteError({ code: "invalid", message: "Pull request management was not negotiated", missing_feature: { feature: wire.PULL_REQUEST_MANAGEMENT_FEATURE, required_minor: wire.PULL_REQUEST_MANAGEMENT_MINOR } }));
    }
    if (call.type === "workspace" && call.call.type === "branch_pull_request" && (this.welcome.protocol.minor < wire.GIT_EXTRAS_MINOR || !this.supported.has(wire.GIT_EXTRAS_FEATURE) || !this.welcome.features.includes(wire.GIT_EXTRAS_FEATURE))) return Promise.reject(new RemoteError({ code: "invalid", message: "Git extras feature negotiation required", missing_feature: { feature: wire.GIT_EXTRAS_FEATURE, required_minor: wire.GIT_EXTRAS_MINOR } }));
    if ((call.type === "daemon_launch_status" || call.type === "shutdown_guarded") && !this.daemonLaunchStatusNegotiated()) {
      return Promise.reject(new RemoteError({
        code: "invalid",
        message: "Daemon launch status feature negotiation required",
        missing_feature: { feature: wire.DAEMON_LAUNCH_STATUS_FEATURE, required_minor: wire.DAEMON_LAUNCH_STATUS_MINOR },
      }));
    }
    if (call.type === "copilot_agent" && !this.copilotNegotiated()) return Promise.reject(new RemoteError({ code: "invalid", message: `Copilot requires ${wire.COPILOT_FEATURE} and minor ${wire.COPILOT_MINOR}`, missing_feature: { feature: wire.COPILOT_FEATURE, required_minor: wire.COPILOT_MINOR } }));
    if (call.type === "turn_patch" && (this.welcome.protocol.minor < wire.CHANGED_FILES_MINOR || !this.supported.has(wire.CHANGED_FILES_FEATURE) || !this.welcome.features.includes(wire.CHANGED_FILES_FEATURE))) return Promise.reject(new Error("Changed files feature negotiation required"));
    const mcpAction = call.type === "submit" && call.command.command.type === "provider_action" && ((call.command.command.plan.action.kind === "mcp_call" || call.command.command.plan.action.kind === "set_app_context") && call.command.command.plan.action.request != null);
    const feedbackAction = call.type === "submit" && call.command.command.type === "provider_action" && call.command.command.plan.action.kind === "upload_feedback" && call.command.command.plan.action.request != null;
    if (call.type === "workspace" && (call.call.type === "attachment_read" || call.call.type === "attachment_delete") && (this.welcome.protocol.minor < wire.ATTACHMENT_ACCESS_MINOR || !this.supported.has(wire.ATTACHMENT_ACCESS_FEATURE) || !this.welcome.features.includes(wire.ATTACHMENT_ACCESS_FEATURE))) return Promise.reject(new Error("Attachment access feature negotiation required"));
    if (call.type === "worktree_location" && (this.welcome.protocol.minor < wire.WORKTREE_LOCATION_MINOR || !this.supported.has(wire.WORKTREE_LOCATION_FEATURE) || !this.welcome.features.includes(wire.WORKTREE_LOCATION_FEATURE))) return Promise.reject(new Error("Worktree location feature negotiation required"));
    const interactive = mcpAction || feedbackAction;
    if ((call.type.startsWith("provider_feedback_") || feedbackAction) && (this.welcome.protocol.minor < wire.FEEDBACK_MINOR || !this.supported.has(wire.FEEDBACK_FEATURE) || !this.welcome.features.includes(wire.FEEDBACK_FEATURE))) return Promise.reject(new Error("Feedback feature negotiation required"));
    if (call.type === "provider_interactive_read" && (this.welcome.protocol.minor < wire.INTERACTIVE_MINOR || !this.supported.has(wire.INTERACTIVE_FEATURE) || !this.welcome.features.includes(wire.INTERACTIVE_FEATURE))) return Promise.reject(new Error("Interactive action reader negotiation required"));
    if (call.type === "mcp_app_host_declare" && (this.welcome.protocol.minor < wire.MCP_APPS_HOST_MINOR || !this.supported.has(wire.MCP_APPS_HOST_FEATURE) || !this.welcome.features.includes(wire.MCP_APPS_HOST_FEATURE))) return Promise.reject(new RemoteError({ code: "invalid", message: `MCP app host feature and minor ${wire.MCP_APPS_HOST_MINOR} required`, missing_feature: { feature: wire.MCP_APPS_HOST_FEATURE, required_minor: wire.MCP_APPS_HOST_MINOR } }));
    if ((call.type.startsWith("mcp_app_") || mcpAction || (call.type === "submit" && call.command.command.type === "answer_elicitation" && call.command.command.response.action === "consent")) && (this.welcome.protocol.minor < wire.MCP_APPS_MINOR || !this.supported.has(wire.MCP_APPS_FEATURE) || !this.welcome.features.includes(wire.MCP_APPS_FEATURE))) return Promise.reject(new Error("MCP app feature negotiation required"));
    if (interactive && ![wire.PROVIDER_INSTANCES_FEATURE, wire.PROVIDER_ACTIONS_FEATURE].every(feature => this.supported.has(feature) && this.welcome.features.includes(feature))) return Promise.reject(new Error("Provider action feature negotiation required"));
    const management = !interactive && (call.type === "provider_action_observation" || call.type === "provider_action_plan" || call.type === "provider_action_operation" || call.type === "provider_action_page" || call.type === "provider_action_receipt" || call.type === "provider_cli_prepare" || call.type === "provider_cli_respond" || call.type === "provider_auth_prepare" || call.type === "provider_auth_interaction" || call.type === "provider_auth_callback" || call.type === "provider_auth_cancel" || call.type === "provider_auth_profiles" || call.type === "provider_credit_quote" || (call.type === "submit" && call.command.command.type === "provider_action"));
    if (management && (this.welcome.protocol.minor < wire.PROVIDER_MANAGEMENT_MINOR || ![wire.PROVIDER_INSTANCES_FEATURE, wire.PROVIDER_ACTIONS_FEATURE, wire.PROVIDER_MANAGEMENT_FEATURE].every(feature => this.supported.has(feature) && this.welcome.features.includes(feature)))) return Promise.reject(new Error("Provider management feature negotiation required"));
    return call.type === "workspace" ? this.workspaceCall(call, signal) : this.unary(call, signal);
  }
  private unary(call: UnaryCall, signal?: AbortSignal, awaitReplyOnCancel = false): Promise<Reply> {
    const id = this.allocate();
    // A settle call is checked and sent as one plain JSON snapshot: a `toJSON` or getter cannot
    // turn the checked call into another one on the wire, where a malformed id ends the connection.
    if (call.type === "settle") {
      try {
        // Read before serializing: a `toJSON` may change the object it serializes.
        const operation = call.call.type;
        const snapshot = JSON.parse(JSON.stringify(call)) as UnaryCall;
        if (snapshot?.type !== "settle" || snapshot.call?.type !== operation) {
          return Promise.reject(new RequestNotSentError("Settle call changed when serialized"));
        }
        call = snapshot;
      } catch (error) {
        return Promise.reject(new RequestNotSentError(error instanceof Error ? error.message : String(error)));
      }
    }
    const unsent = this.preflight({ frame: "call", body: { id, call } });
    if (unsent) return Promise.reject(unsent);
    const editing = call.type === "workspace" && call.call.type === "edit_file";
    const cancellable = call.type !== "submit" && !editing;
    if (signal?.aborted) return Promise.reject(abortReason(signal));
    let sent = false;
    let cancelRequested = false;
    const sendCancel = () => { void this.send({ frame: "cancel", body: { id } }).catch(() => {}); };
    const cancel = () => {
      const pending = this.pending.get(id);
      if (!pending) return;
      if (!awaitReplyOnCancel && "reject" in pending) {
        // Retire the call ID locally so any late reply/error is absorbed without failing the connection.
        this.pending.delete(id);
        this.cancelWorkspace(id);
        const reason = abortReason(signal);
        pending.reject(editing ? new FileEditOutcomeUnknownError(reason) : reason);
      }
      if (!cancellable) return;
      if (sent) sendCancel();
      else cancelRequested = true;
    };
    const reply = new Promise<Reply>((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      signal?.addEventListener("abort", cancel, { once: true });
      void this.send({ frame: "call", body: { id, call } }).then(() => {
        sent = true;
        if (cancelRequested) sendCancel();
      }, error => { this.pending.delete(id); reject(error); });
    });
    return signal ? reply.finally(() => signal.removeEventListener("abort", cancel)) : reply;
  }

  pullRequestInteractionNegotiated(): boolean {
    return this.pullRequestLifecycleNegotiated()
      && this.welcome.protocol.minor >= wire.PULL_REQUEST_INTERACTION_MINOR
      && this.supported.has(wire.PULL_REQUEST_INTERACTION_FEATURE)
      && this.welcome.features.includes(wire.PULL_REQUEST_INTERACTION_FEATURE);
  }

  pullRequestEditsNegotiated(): boolean {
    return this.pullRequestInteractionNegotiated()
      && this.welcome.protocol.minor >= wire.PULL_REQUEST_EDITS_MINOR
      && this.supported.has(wire.PULL_REQUEST_EDITS_FEATURE)
      && this.welcome.features.includes(wire.PULL_REQUEST_EDITS_FEATURE);
  }

  pullRequestCommentsNegotiated(): boolean {
    return this.pullRequestEditsNegotiated()
      && this.welcome.protocol.minor >= wire.PULL_REQUEST_COMMENTS_MINOR
      && this.supported.has(wire.PULL_REQUEST_COMMENTS_FEATURE)
      && this.welcome.features.includes(wire.PULL_REQUEST_COMMENTS_FEATURE);
  }

  pullRequestReviewHeadGuardNegotiated(): boolean {
    return this.pullRequestInteractionNegotiated()
      && this.featureNegotiated(wire.PULL_REQUEST_REVIEW_HEAD_GUARD_FEATURE, wire.PULL_REQUEST_REVIEW_HEAD_GUARD_MINOR);
  }
  pullRequestReviewGuideNegotiated(): boolean {
    return this.featureNegotiated(wire.PULL_REQUEST_REVIEW_GUIDE_FEATURE, wire.PULL_REQUEST_REVIEW_GUIDE_MINOR);
  }

  pullRequestStackActionsNegotiated(): boolean {
    return this.featureNegotiated(wire.PULL_REQUEST_STACK_ACTIONS_FEATURE, wire.PULL_REQUEST_STACK_ACTIONS_MINOR);
  }

  pullRequestListRankingNegotiated(): boolean {
    return this.pullRequestLifecycleNegotiated()
      && this.featureNegotiated(wire.PULL_REQUEST_LIST_RANKING_FEATURE, wire.PULL_REQUEST_LIST_RANKING_MINOR);
  }

  pullRequestLifecycleNegotiated(): boolean {
    return this.welcome.protocol.minor >= wire.PULL_REQUEST_LIFECYCLE_MINOR
      && [wire.PULL_REQUEST_MANAGEMENT_FEATURE, wire.PULL_REQUEST_LIFECYCLE_FEATURE].every(
        feature => this.supported.has(feature) && this.welcome.features.includes(feature),
      );
  }

  daemonLaunchStatusNegotiated(): boolean {
    return this.welcome.protocol.minor >= wire.DAEMON_LAUNCH_STATUS_MINOR &&
      this.supported.has(wire.DAEMON_LAUNCH_STATUS_FEATURE) &&
      this.welcome.features.includes(wire.DAEMON_LAUNCH_STATUS_FEATURE) &&
      this.welcome.instance_id != null;
  }

  daemonLaunchStatusProvidersNegotiated(): boolean {
    return this.daemonLaunchStatusNegotiated() &&
      this.welcome.protocol.minor >= wire.DAEMON_LAUNCH_STATUS_PROVIDERS_MINOR &&
      this.supported.has(wire.DAEMON_LAUNCH_STATUS_PROVIDERS_FEATURE) &&
      this.welcome.features.includes(wire.DAEMON_LAUNCH_STATUS_PROVIDERS_FEATURE);
  }

  async daemonLaunchStatus(): Promise<DaemonLaunchStatus> {
    const reply = await this.call({ type: "daemon_launch_status" });
    if (reply.type !== "daemon_launch_status") throw new Error("Expected daemon launch status reply");
    return reply.status;
  }

  async shutdownGuarded(instance: string, onlyIfIdle: boolean): Promise<void> {
    const reply = await this.call({ type: "shutdown_guarded", instance, only_if_idle: onlyIfIdle });
    if (reply.type !== "shutting_down") throw new Error("Expected shutdown acknowledgement");
  }

  private sshOnboardingError() {
    if (this.welcome.protocol.minor >= wire.SSH_ONBOARDING_MINOR && this.supported.has(wire.SSH_ONBOARDING_FEATURE) && this.welcome.features.includes(wire.SSH_ONBOARDING_FEATURE)) return undefined;
    return new RemoteError({
      code: "invalid", message: `SSH onboarding requires ${wire.SSH_ONBOARDING_FEATURE} and minor ${wire.SSH_ONBOARDING_MINOR}`,
      missing_feature: { feature: wire.SSH_ONBOARDING_FEATURE, required_minor: wire.SSH_ONBOARDING_MINOR },
    });
  }

  sshHostSuggestionsNegotiated() {
    return this.sshOnboardingError() === undefined
      && this.welcome.protocol.minor >= wire.SSH_ONBOARDING_INTERACTIONS_MINOR
      && this.supported.has(wire.SSH_ONBOARDING_INTERACTIONS_FEATURE)
      && this.welcome.features.includes(wire.SSH_ONBOARDING_INTERACTIONS_FEATURE);
  }

  async sshPreflight(target: SshEnvironmentTarget, signal?: AbortSignal): Promise<SshPreflightOutcome> {
    const error = this.sshOnboardingError();
    if (error) throw error;
    if (signal?.aborted) return { type: "failed", state: "cancelled", message: "SSH setup cancelled" };
    const reply = await this.unary({ type: "ssh_preflight", target }, signal, true);
    if (reply.type !== "ssh_preflight") throw new Error("Expected SSH preflight reply");
    return reply.outcome;
  }
  providerRuntimeModeLimitsNegotiated(): boolean {
    return this.welcome.protocol.minor >= wire.PROVIDER_RUNTIME_MODE_LIMITS_MINOR
      && this.supported.has(wire.PROVIDER_RUNTIME_MODE_LIMITS_FEATURE)
      && this.welcome.features.includes(wire.PROVIDER_RUNTIME_MODE_LIMITS_FEATURE);
  }

  async providerRuntimeModeLimits(binding: InstanceBinding, project: string): Promise<RuntimeModeLimit[]> {
    const reply = await this.call({ type: "provider_runtime_mode_limits", binding, project });
    if (reply.type !== "provider_runtime_mode_limits") throw new Error("Expected runtime mode limits reply");
    return reply.limits;
  }

  providerLaunchArgumentsNegotiated(): boolean {
    return this.welcome.protocol.minor >= wire.PROVIDER_LAUNCH_ARGUMENTS_MINOR
      && this.supported.has(wire.PROVIDER_LAUNCH_ARGUMENTS_FEATURE)
      && this.welcome.features.includes(wire.PROVIDER_LAUNCH_ARGUMENTS_FEATURE);
  }

  providerAccounts2Negotiated(): boolean {
    return this.welcome.protocol.minor >= wire.PROVIDER_ACCOUNTS_2_MINOR
      && [wire.PROVIDER_INSTANCES_FEATURE, wire.PROVIDER_ACCOUNTS_2_FEATURE].every(
        feature => this.supported.has(feature) && this.welcome.features.includes(feature),
      );
  }

  /** Both peers negotiated the experimental Copilot provider kind at wire 6.33. */
  copilotNegotiated() {
    return this.welcome.protocol.minor >= wire.COPILOT_MINOR && this.supported.has(wire.COPILOT_FEATURE) && this.welcome.features.includes(wire.COPILOT_FEATURE);
  }
  /** Both peers opted into Copilot Auto runtime mode at wire 6.161. */
  copilotAssistedPermissionsNegotiated(): boolean {
    return this.copilotNegotiated()
      && this.featureNegotiated(wire.COPILOT_ASSISTED_PERMISSIONS_FEATURE, wire.COPILOT_ASSISTED_PERMISSIONS_MINOR);
  }
  /** Copilot Sends may enable gupd's task and thread tools (wire 6.99). */
  copilotTaskToolsNegotiated() {
    return this.copilotNegotiated() && this.welcome.protocol.minor >= wire.COPILOT_TASK_TOOLS_MINOR
      && this.supported.has(wire.COPILOT_TASK_TOOLS_FEATURE) && this.welcome.features.includes(wire.COPILOT_TASK_TOOLS_FEATURE);
  }
  /** Both peers also negotiated Copilot's provider-grade reads at wire 6.38. */
  copilotReadsNegotiated() {
    return this.copilotNegotiated() && this.welcome.protocol.minor >= wire.COPILOT_READS_MINOR && this.supported.has(wire.COPILOT_READS_FEATURE) && this.welcome.features.includes(wire.COPILOT_READS_FEATURE);
  }
  /** Both peers negotiated Copilot's context inputs at wire 6.54. */
  copilotToolsNegotiated(): boolean {
    return this.copilotNegotiated() && this.welcome.protocol.minor >= wire.COPILOT_TOOLS_MINOR && this.supported.has(wire.COPILOT_TOOLS_FEATURE) && this.welcome.features.includes(wire.COPILOT_TOOLS_FEATURE);
  }

  /** Both peers negotiated the Copilot structured-question source. */
  copilotQuestionsNegotiated(): boolean {
    return this.copilotNegotiated() && this.welcome.protocol.minor >= wire.COPILOT_QUESTIONS_MINOR &&
      this.supported.has(wire.COPILOT_QUESTIONS_FEATURE) && this.welcome.features.includes(wire.COPILOT_QUESTIONS_FEATURE);
  }

  /** Both peers read a turn's receipt by its exact payload (`tr`), which gupd checks against the stored digest. */
  turnReceiptsNegotiated(): boolean {
    return this.welcome.protocol.minor >= wire.TURN_RECEIPTS_MINOR && this.supported.has(wire.TURN_RECEIPTS_FEATURE) && this.welcome.features.includes(wire.TURN_RECEIPTS_FEATURE);
  }
  forkHistoryNegotiated(): boolean {
    return Math.min(wire.SDK_PROTOCOL_MINOR, this.welcome.protocol.minor) >= wire.FORK_HISTORY_MINOR
      && this.supported.has(wire.FORK_HISTORY_FEATURE)
      && this.welcome.features.includes(wire.FORK_HISTORY_FEATURE);
  }

  providerContractsV2Negotiated(): boolean {
    return wire.SDK_PROTOCOL_MINOR >= wire.PROVIDER_CONTRACTS_V2_MINOR
      && this.welcome.protocol.minor >= wire.PROVIDER_CONTRACTS_V2_MINOR
      && this.supported.has(wire.PROVIDER_CONTRACTS_V2_FEATURE)
      && this.welcome.features.includes(wire.PROVIDER_CONTRACTS_V2_FEATURE);
  }

  copilotParityNegotiated(): boolean {
    return this.copilotNegotiated() && this.welcome.protocol.minor >= wire.COPILOT_PARITY_MINOR && this.supported.has(wire.COPILOT_PARITY_FEATURE) && this.welcome.features.includes(wire.COPILOT_PARITY_FEATURE);
  }
  /** Both peers can read Copilot Auto and Fusion routing preferences. */
  copilotAutoNegotiated(): boolean {
    return this.copilotNegotiated()
      && this.welcome.protocol.minor >= wire.COPILOT_AUTO_MINOR
      && this.supported.has(wire.COPILOT_AUTO_FEATURE)
      && this.welcome.features.includes(wire.COPILOT_AUTO_FEATURE);
  }
  /** Both peers can read provider Send input support and typed input refusals. */
  turnInputNegotiated(): boolean {
    return this.welcome.protocol.minor >= wire.TURN_INPUT_MINOR && this.supported.has(wire.TURN_INPUT_FEATURE) && this.welcome.features.includes(wire.TURN_INPUT_FEATURE);
  }
  /** Both peers negotiated message `status` at wire 6.39: a reply a steer cut off reads as `interrupted`. */
  messageStatusNegotiated() {
    return this.welcome.protocol.minor >= wire.MESSAGE_STATUS_MINOR && this.supported.has(wire.MESSAGE_STATUS_FEATURE) && this.welcome.features.includes(wire.MESSAGE_STATUS_FEATURE);
  }
  /** Both peers negotiated project onboarding at wire 6.44. */
  projectOnboardingNegotiated() {
    return this.welcome.protocol.minor >= wire.PROJECT_ONBOARDING_MINOR
      && this.supported.has(wire.PROJECT_ONBOARDING_FEATURE)
      && this.welcome.features.includes(wire.PROJECT_ONBOARDING_FEATURE);
  }
  subagentControlsNegotiated(): boolean {
    return this.welcome.protocol.minor >= wire.SUBAGENT_CONTROLS_MINOR
      && [wire.SUBAGENT_CONTROLS_FEATURE, wire.NATIVE_CHILDREN_FEATURE].every(
        feature => this.supported.has(feature) && this.welcome.features.includes(feature),
      );
  }
  subagentControlsV2Negotiated(): boolean {
    return this.subagentControlsNegotiated()
      && this.welcome.protocol.minor >= wire.SUBAGENT_CONTROLS_V2_MINOR
      && this.supported.has(wire.SUBAGENT_CONTROLS_V2_FEATURE)
      && this.welcome.features.includes(wire.SUBAGENT_CONTROLS_V2_FEATURE);
  }

  deleteTerminalTeardownNegotiated(): boolean {
    return this.welcome.protocol.minor >= wire.DELETE_TERMINAL_TEARDOWN_MINOR
      && this.supported.has(wire.DELETE_TERMINAL_TEARDOWN_FEATURE)
      && this.welcome.features.includes(wire.DELETE_TERMINAL_TEARDOWN_FEATURE);
  }

  /**
   * Terminal cleanup of an archive, thread delete or project delete, by its command ID. On a
   * connection that negotiated this read and holds `conversations.read`, the Submit reply
   * arrives before cleanup settles; poll this until it is no longer pending.
   */
  async deleteTerminalTeardown(command: string) {
    const reply = await this.call({ type: "delete_terminal_teardown", command });
    if (reply.type !== "delete_terminal_teardown") throw new Error("Expected delete terminal teardown outcome");
    return reply.outcome ?? null;
  }

  allowChildApprovalForSession(command: string, target: ChildApprovalTarget): Promise<Receipt> {
    return this.answerChildApproval(command, target, "accept_for_session");
  }

  async childStopPage(root: string, after: ChildStopCursor = { section: "child_stops", after: 0 }, limit = 256) {
    const reply = await this.call({ type: "background_page", root, after, limit });
    if (reply.type !== "background_page" || (reply.page.next != null && reply.page.next.section !== "child_stops")) {
      throw new Error("Expected a child Stop page");
    }
    return { items: reply.page.child_stops ?? [], next: reply.page.next ?? null };
  }

  async answerQuestion(
    id: string,
    question: Pick<Question, "id" | "thread" | "session_epoch">,
    answer: NonNullable<Question["reply"]>,
    messageTurn?: MessageQuestionTurn,
  ): Promise<Receipt> {
    const reply = await this.call({
      type: "submit",
      command: { id, command: {
        type: "answer_question", thread: question.thread, question: question.id,
        session_epoch: question.session_epoch, reply: answer,
        ...(messageTurn === undefined ? {} : { message_turn: messageTurn }),
      } },
    });
    if (reply.type !== "submitted" || reply.receipt.command !== id) throw new Error("Expected the question answer receipt");
    return reply.receipt;
  }

  async dismissQuestion(
    id: string,
    question: Pick<Question, "id" | "thread" | "session_epoch">,
  ): Promise<Receipt> {
    const reply = await this.call({
      type: "submit",
      command: { id, command: {
        type: "dismiss_question", thread: question.thread, question: question.id,
        session_epoch: question.session_epoch,
      } },
    });
    if (reply.type !== "submitted" || reply.receipt.command !== id) throw new Error("Expected the question dismissal receipt");
    return reply.receipt;
  }

  async answerChildApproval(command: string, target: ChildApprovalTarget, decision: ChildApprovalDecision): Promise<Receipt> {
    const reply = await this.call({ type: "submit", command: { id: command, command: { type: "answer_child_approval", target, decision } } });
    if (reply.type !== "submitted" || reply.receipt.command !== command) throw new Error("Expected the child approval receipt");
    return reply.receipt;
  }
  async backgroundPage(
    root: string,
    after: BackgroundPageCall["after"] = null,
    limit = this.welcome.page_records,
    pending = false,
  ): Promise<Extract<Reply, { type: "background_page" }>["page"]> {
    const reply = await this.call({ type: "background_page", root, after, limit, ...(pending ? { pending } : {}) });
    if (reply.type !== "background_page") throw new Error("Expected background page reply");
    return reply.page;
  }

  /**
   * T3's background work Stop for a root whose run has ended: stops every named live owner's
   * work through the receipt-backed `background` command, with Stop's permission. Read the
   * outcome with backgroundOperation; an unconfirmed Stop is never resent.
   */
  async stopBackgroundWork(command: string, operation: string, owners: StopOwnersRequest["observed"]): Promise<Receipt> {
    const reply = await this.call({ type: "submit", command: { id: command, command: { type: "background", operation, request: { kind: "stop_owners", observed: owners } } } });
    if (reply.type !== "submitted" || reply.receipt.command !== command) throw new Error("Expected the background Stop receipt");
    return reply.receipt;
  }

  async backgroundOperation(root: string, operation: string): Promise<Extract<Reply, { type: "background_operation" }>> {
    const reply = await this.call({ type: "background_operation", root, operation });
    if (reply.type !== "background_operation" || reply.operation.id !== operation || reply.operation.root !== root) {
      throw new Error("Expected the scoped background operation");
    }
    return reply;
  }

  projectCloneTrackerNegotiated(): boolean {
    return this.projectOnboardingNegotiated()
      && this.cloneTrackerDeclared();
  }

  private cloneTrackerDeclared(): boolean {
    return this.welcome.protocol.minor >= wire.PROJECT_CLONE_TRACKER_MINOR
      && this.supported.has(wire.PROJECT_CLONE_TRACKER_FEATURE)
      && this.welcome.features.includes(wire.PROJECT_CLONE_TRACKER_FEATURE);
  }

  projectClonesV2Negotiated(): boolean {
    return Math.min(wire.SDK_PROTOCOL_MINOR, this.welcome.protocol.minor) >= wire.PROJECT_CLONES_V2_MINOR
      && this.supported.has(wire.PROJECT_CLONES_V2_FEATURE)
      && this.welcome.features.includes(wire.PROJECT_CLONES_V2_FEATURE);
  }

  private projectOnboardingError(call: Extract<Call, { type: "workspace" }>["call"]): RemoteError | undefined {
    if (call.type === "project_clones_page" || call.type === "watch_project_clones") {
      return this.projectClonesV2Negotiated() ? undefined : projectClonesV2Missing();
    }
    const tracker = requiresProjectCloneTracker(call);
    if (tracker && !this.cloneTrackerDeclared()) {
      return new RemoteError({
        code: "invalid",
        message: "Project clone tracker was not negotiated on this connection",
        missing_feature: { feature: wire.PROJECT_CLONE_TRACKER_FEATURE, required_minor: wire.PROJECT_CLONE_TRACKER_MINOR },
      });
    }
    if ((tracker || ["browse_folders", "repository_identity", "recent_project_folders",
      "observe_project_destination", "submit_project_onboarding", "project_repository"].includes(call.type))
      && !this.projectOnboardingNegotiated()) {
      return new RemoteError({
        code: "invalid",
        message: "Project onboarding was not negotiated on this connection",
        missing_feature: { feature: wire.PROJECT_ONBOARDING_FEATURE, required_minor: wire.PROJECT_ONBOARDING_MINOR },
      });
    }
  }

  /** Both peers negotiated native resume at wire 6.40: `continue_run` and a run's `continues` link. */
  continueRunNegotiated() {
    return this.welcome.protocol.minor >= wire.CONTINUE_RUN_MINOR && this.supported.has(wire.CONTINUE_RUN_FEATURE) && this.welcome.features.includes(wire.CONTINUE_RUN_FEATURE);
  }
  worktreeSetupRecordNegotiated() {
    return this.welcome.protocol.minor >= wire.WORKTREE_SETUP_RECORD_MINOR
      && this.supported.has(wire.WORKTREE_SETUP_RECORD_FEATURE)
      && this.welcome.features.includes(wire.WORKTREE_SETUP_RECORD_FEATURE);
  }
  worktreeSetupControlsNegotiated() {
    return this.worktreeSetupRecordNegotiated()
      && this.welcome.protocol.minor >= wire.WORKTREE_SETUP_CONTROLS_MINOR
      && this.supported.has(wire.WORKTREE_SETUP_CONTROLS_FEATURE)
      && this.welcome.features.includes(wire.WORKTREE_SETUP_CONTROLS_FEATURE);
  }
  /** Held first turns, `preparingStage` and `heldTurn` on the card, and cancellation of a retried attempt. */
  worktreeSetupControlsV2Negotiated() {
    return this.worktreeSetupControlsNegotiated()
      && this.welcome.protocol.minor >= wire.WORKTREE_SETUP_CONTROLS_V2_MINOR
      && this.supported.has(wire.WORKTREE_SETUP_CONTROLS_V2_FEATURE)
      && this.welcome.features.includes(wire.WORKTREE_SETUP_CONTROLS_V2_FEATURE);
  }
  conversationProjectionsNegotiated() {
    return this.welcome.protocol.minor >= wire.CONVERSATION_PROJECTIONS_MINOR
      && this.supported.has(wire.CONVERSATION_PROJECTIONS_FEATURE)
      && this.welcome.features.includes(wire.CONVERSATION_PROJECTIONS_FEATURE);
  }
  backgroundWatchNegotiated() {
    return this.welcome.protocol.minor >= wire.BACKGROUND_WATCH_MINOR
      && this.welcome.features.includes(wire.BACKGROUND_WATCH_FEATURE)
      && this.supported.has(wire.BACKGROUND_WATCH_FEATURE)
      && this.supported.has(wire.PROVIDER_INSTANCES_FEATURE)
      && this.supported.has(wire.RETAINED_WORK_FEATURE)
      && this.supported.has(wire.NATIVE_CHILDREN_FEATURE);
  }
  backgroundRowsNegotiated() {
    return this.featureNegotiated(wire.BACKGROUND_ROWS_FEATURE, wire.BACKGROUND_ROWS_MINOR)
      && this.supported.has(wire.PROVIDER_INSTANCES_FEATURE)
      && this.supported.has(wire.RETAINED_WORK_FEATURE)
      && this.supported.has(wire.NATIVE_CHILDREN_FEATURE);
  }
  backgroundLabelsNegotiated() {
    return this.welcome.protocol.minor >= wire.BACKGROUND_LABELS_MINOR
      && this.welcome.features.includes(wire.BACKGROUND_LABELS_FEATURE)
      && this.supported.has(wire.BACKGROUND_LABELS_FEATURE)
      && this.supported.has(wire.PROVIDER_INSTANCES_FEATURE)
      && this.supported.has(wire.RETAINED_WORK_FEATURE)
      && this.supported.has(wire.NATIVE_CHILDREN_FEATURE);
  }
  threadShellNegotiated() {
    return this.welcome.protocol.minor >= wire.THREAD_SHELL_MINOR
      && this.supported.has(wire.THREAD_SHELL_FEATURE)
      && this.welcome.features.includes(wire.THREAD_SHELL_FEATURE);
  }
  activeCatalogNegotiated() {
    return (this.threadShellNegotiated() || this.catalogWatchResumeNegotiated())
      && this.welcome.protocol.minor >= wire.ACTIVE_CATALOG_MINOR
      && this.supported.has(wire.ACTIVE_CATALOG_FEATURE)
      && this.welcome.features.includes(wire.ACTIVE_CATALOG_FEATURE);
  }
  catalogWatchResumeNegotiated(): boolean {
    return this.featureNegotiated(wire.CATALOG_WATCH_RESUME_FEATURE, wire.CATALOG_WATCH_RESUME_MINOR);
  }
  catalogThreadModelNegotiated() {
    return (this.threadShellNegotiated() || this.featureNegotiated(wire.SIDEBAR_FEATURE, wire.CATALOG_THREAD_MODEL_MINOR))
      && this.featureNegotiated(wire.CATALOG_THREAD_MODEL_FEATURE, wire.CATALOG_THREAD_MODEL_MINOR);
  }
  reportedModelNegotiated() {
    return this.catalogThreadModelNegotiated() && this.featureNegotiated(wire.REPORTED_MODEL_FEATURE, wire.REPORTED_MODEL_MINOR);
  }
  threadTitleRegenerationNegotiated() {
    return this.threadShellNegotiated()
      && this.welcome.protocol.minor >= wire.THREAD_TITLE_REGENERATION_MINOR
      && this.supported.has(wire.THREAD_TITLE_REGENERATION_FEATURE)
      && this.welcome.features.includes(wire.THREAD_TITLE_REGENERATION_FEATURE);
  }
  worktreeOptionsNegotiated() {
    return this.welcome.protocol.minor >= wire.WORKTREE_OPTIONS_MINOR && this.supported.has(wire.WORKTREE_OPTIONS_FEATURE) && this.welcome.features.includes(wire.WORKTREE_OPTIONS_FEATURE);
  }
  /** Both peers negotiated reply contexts at wire 6.41: a file context's `reply` in sends, queued turns and their reads. */
  replyContextNegotiated() {
    return this.welcome.protocol.minor >= wire.REPLY_CONTEXT_MINOR && this.supported.has(wire.REPLY_CONTEXT_FEATURE) && this.welcome.features.includes(wire.REPLY_CONTEXT_FEATURE);
  }
  pullRequestReviewNegotiated() {
    return this.welcome.protocol.minor >= wire.PULL_REQUEST_REVIEW_MINOR
      && this.supported.has(wire.PULL_REQUEST_REVIEW_FEATURE)
      && this.welcome.features.includes(wire.PULL_REQUEST_REVIEW_FEATURE);
  }
  /** Both peers negotiated typed extension use refusals at wire 6.42: errors carry `extension_refusal`. */
  obligationsNegotiated() {
    return this.welcome.protocol.minor >= wire.OBLIGATIONS_MINOR && this.supported.has(wire.OBLIGATIONS_FEATURE) && this.welcome.features.includes(wire.OBLIGATIONS_FEATURE);
  }
  /** Both peers declared environment theme publication and background reads at wire 6.43. */
  environmentThemesNegotiated() {
    return this.welcome.protocol.minor >= wire.ENVIRONMENT_THEMES_MINOR && this.supported.has(wire.ENVIRONMENT_THEMES_FEATURE) && this.welcome.features.includes(wire.ENVIRONMENT_THEMES_FEATURE);
  }
  terminalReplayNegotiated() {
    return this.welcome.protocol.minor >= wire.TERMINAL_REPLAY_MINOR
      && this.supported.has(wire.TERMINAL_REPLAY_FEATURE) && this.welcome.features.includes(wire.TERMINAL_REPLAY_FEATURE);
  }
  terminalLifecycleNegotiated() {
    return this.terminalReplayNegotiated() && this.welcome.protocol.minor >= wire.TERMINAL_LIFECYCLE_MINOR
      && this.supported.has(wire.TERMINAL_LIFECYCLE_FEATURE) && this.welcome.features.includes(wire.TERMINAL_LIFECYCLE_FEATURE);
  }
  /** Both peers declared environment theme writes at wire 6.57. */
  environmentThemePublishNegotiated() {
    return this.welcome.protocol.minor >= wire.ENVIRONMENT_THEME_PUBLISH_MINOR
      && this.supported.has(wire.ENVIRONMENT_THEME_PUBLISH_FEATURE)
      && this.welcome.features.includes(wire.ENVIRONMENT_THEME_PUBLISH_FEATURE);
  }
  /** Both peers declared theme syntax colors at wire 6.180, on top of environment themes. */
  environmentThemeSyntaxNegotiated() {
    return this.environmentThemesNegotiated()
      && this.featureNegotiated(wire.ENVIRONMENT_THEME_SYNTAX_FEATURE, wire.ENVIRONMENT_THEME_SYNTAX_MINOR);
  }
  /** Both peers declared Codex service tiers at wire 6.181. */
  serviceTierNegotiated() {
    return this.featureNegotiated(wire.SERVICE_TIER_FEATURE, wire.SERVICE_TIER_MINOR);
  }
  /** Both peers negotiated captured input in an active steer at wire 6.52. */
  steerContextNegotiated() {
    return this.welcome.protocol.major === wire.PROTOCOL_MAJOR && this.welcome.protocol.minor >= wire.STEER_CONTEXT_MINOR
      && this.supported.has(wire.STEER_CONTEXT_FEATURE) && this.welcome.features.includes(wire.STEER_CONTEXT_FEATURE);
  }
  restartFollowupNegotiated() {
    return this.welcome.protocol.minor >= wire.RESTART_FOLLOWUP_MINOR
      && this.supported.has(wire.RESTART_FOLLOWUP_FEATURE) && this.welcome.features.includes(wire.RESTART_FOLLOWUP_FEATURE);
  }
  /** Copilot's SDK provider descriptor, probed by the daemon now. */
  async copilotAgent() {
    const reply = await this.call({ type: "copilot_agent" });
    if (reply.type !== "copilot_agent") throw new Error("Expected Copilot agent reply");
    return reply.agent;
  }
  async providerMaintenance(provider: ProviderKind, refresh = false): Promise<ProviderMaintenanceStatus> {
    const reply = await this.call({ type: "provider_maintenance", provider, refresh });
    if (reply.type !== "provider_maintenance" || reply.status.provider !== provider) {
      throw new Error("Expected provider maintenance status");
    }
    return reply.status;
  }

  /** Read the CLI's update status. The daemon applies enableProviderUpdateChecks. */
  async copilotMaintenance(refresh = false) {
    const reply = await this.call({ type: "provider_maintenance", provider: "copilot", refresh });
    if (reply.type !== "provider_maintenance") throw new Error("Expected Copilot maintenance status");
    return reply.status;
  }
  async generateGitText(project: WorkspaceRequest<"generate_git_text">["project"], request: GitTextGenerationRequest): Promise<GitTextGenerationResult> {
    const reply = await this.call({ type: "workspace", call: { type: "generate_git_text", project, request } });
    if (reply.type !== "workspace" || reply.reply.type !== "generate_git_text") throw new Error("Expected Git text generation reply");
    return reply.reply.result;
  }
  async reviewDiffPreview(request: WorkspaceRequest<"review_diff_preview">, signal?: AbortSignal) {
    const reply = await this.call({ type: "workspace", call: { ...request, type: "review_diff_preview" } }, signal);
    if (reply.type !== "workspace" || reply.reply.type !== "review_diff_preview") throw new Error("Expected review diff preview reply");
    return reply.reply.result;
  }
  async reviewBranchCommits(request: WorkspaceRequest<"review_branch_commits">, signal?: AbortSignal) {
    const reply = await this.call({ type: "workspace", call: { ...request, type: "review_branch_commits" } }, signal);
    if (reply.type !== "workspace" || reply.reply.type !== "review_branch_commits") throw new Error("Expected review branch commits reply");
    return reply.reply.result;
  }
  async reviewDiffFileContents(request: WorkspaceRequest<"review_diff_file_contents">) {
    const reply = await this.call({ type: "workspace", call: { ...request, type: "review_diff_file_contents" } });
    if (reply.type !== "workspace" || reply.reply.type !== "review_diff_file_contents") throw new Error("Expected review diff file contents reply");
    return reply.reply.result;
  }
  async pullRequestDiffFileContents(request: WorkspaceRequest<"pull_request_diff_file_contents">, signal?: AbortSignal) {
    const reply = await this.call({ type: "workspace", call: { ...request, type: "pull_request_diff_file_contents" } }, signal);
    if (reply.type !== "workspace" || reply.reply.type !== "pull_request_diff_file_contents") throw new Error("Expected pull request diff file contents reply");
    return reply.reply.result;
  }
  async readFile(request: WorkspaceRequest<"read_file">) {
    const reply = await this.call({ type: "workspace", call: { ...request, type: "read_file" } });
    if (reply.type !== "workspace" || reply.reply.type !== "read_file") throw new Error("Expected workspace file reply");
    return reply.reply.result;
  }
  /** Aborting `signal` stops waiting and cancels the read in gupd. */
  async readFileRange(request: WorkspaceRequest<"read_file_range">, signal?: AbortSignal) {
    const reply = await this.call({ type: "workspace", call: { ...request, type: "read_file_range" } }, signal);
    if (reply.type !== "workspace" || reply.reply.type !== "read_file_range") throw new Error("Expected workspace file range reply");
    return reply.reply.result;
  }
  /** Sends once. If the reply is lost, read the file to reconcile before retrying. */
  async writeFile(request: WorkspaceRequest<"write_file">) {
    const reply = await this.call({ type: "workspace", call: { ...request, type: "write_file" } });
    if (reply.type !== "workspace" || reply.reply.type !== "write_file") throw new Error("Expected workspace file write reply");
    return reply.reply.result;
  }
  /** Sends a guarded edit once without retrying. Captures request fields synchronously before
   * async work, canonicalizes accepted UUID forms, computes the canonical edit digest internally,
   * and verifies the returned receipt matches `(id, store, digest)`. Rethrows `RequestNotSentError`
   * and definite `RemoteError` responses (excluding `ConnectionFatalError` and uncertain codes);
   * all uncertain outcomes reject with `FileEditOutcomeUnknownError` so callers reconcile via
   * `fileWriteReceipt` with the original `(project, id, store, digest)`. */
  async editFile(request: WorkspaceRequest<"edit_file">) {
    const id = canonicalUuid(request.id);
    const store = canonicalUuid(request.store);
    const project = canonicalUuid(request.project);
    const path = request.path;
    const expected_revision = request.expected_revision;
    const contents = request.contents;
    const expectedDigest = await fileEditDigest({
      project,
      store,
      path,
      expected_revision,
      contents,
    });
    try {
      const reply = await this.call({
        type: "workspace",
        call: { type: "edit_file", id, store, project, path, expected_revision, contents },
      });
      if (
        reply.type !== "workspace" ||
        reply.reply.type !== "edit_file" ||
        canonicalUuid(reply.reply.receipt.id) !== id ||
        canonicalUuid(reply.reply.receipt.store) !== store ||
        reply.reply.receipt.digest !== expectedDigest
      ) {
        throw new FileEditOutcomeUnknownError("Unexpected workspace guarded file edit reply");
      }
      return reply.reply.receipt;
    } catch (error) {
      if (error instanceof RequestNotSentError) throw error;
      if (
        error instanceof RemoteError &&
        !(error instanceof ConnectionFatalError) &&
        !["outcome_unknown", "internal", "protocol"].includes(error.detail.code)
      ) {
        throw error;
      }
      if (error instanceof FileEditOutcomeUnknownError) throw error;
      throw new FileEditOutcomeUnknownError(error);
    }
  }
  /** Read-only durable receipt lookup scoped to `(project, id, store)` and optional `digest`. */
  async fileWriteReceipt(request: WorkspaceRequest<"file_write_receipt">) {
    const project = canonicalUuid(request.project);
    const id = canonicalUuid(request.id);
    const store = canonicalUuid(request.store);
    const digest = request.digest;
    const call: WorkspaceCall = digest === undefined
      ? { type: "file_write_receipt", project, id, store }
      : { type: "file_write_receipt", project, id, store, digest };
    const reply = await this.call({ type: "workspace", call });
    if (reply.type !== "workspace" || reply.reply.type !== "file_write_receipt") {
      throw new Error("Expected workspace file write receipt reply");
    }
    const receipt = reply.reply.receipt ?? null;
    if (
      receipt &&
      (canonicalUuid(receipt.id) !== id ||
        canonicalUuid(receipt.store) !== store ||
        (digest != null && receipt.digest !== digest))
    ) {
      throw new Error("Expected matching workspace file write receipt");
    }
    return receipt;
  }
  async fileMetadata(request: WorkspaceRequest<"file_metadata">) {
    const reply = await this.call({ type: "workspace", call: { ...request, type: "file_metadata" } });
    if (reply.type !== "workspace" || reply.reply.type !== "file_metadata") throw new Error("Expected workspace file metadata reply");
    return reply.reply.entries;
  }
  async listIgnoredFiles(request: WorkspaceRequest<"list_ignored_files">) {
    const reply = await this.call({ type: "workspace", call: { ...request, type: "list_ignored_files" } });
    if (reply.type !== "workspace" || reply.reply.type !== "list_ignored_files") throw new Error("Expected workspace ignored files reply");
    return { entries: reply.reply.entries, truncated: reply.reply.truncated };
  }
  private workspaceCall(call: Extract<UnaryCall, { type: "workspace" }>, signal?: AbortSignal) {
    // Queued previews must not occupy gupd's per-connection slots ahead of interactive reads.
    const send = () => this.workspaceJobs.run(() => this.unary(call, signal), signal);
    return isWorkspaceReview(call.call) ? this.reviewJobs.run(send, signal) : send();
  }
  async turnPatch(thread: string, run: string, signal?: AbortSignal) {
    const reply = await this.call({ type: "turn_patch", thread, run }, signal);
    if (reply.type !== "turn_patch") throw new Error("Expected turn patch reply");
    return reply.patch;
  }
  async threadTurnDiff(input: {
    thread: string;
    from: string | null;
    to: string;
    ignoreWhitespace?: boolean;
  }, signal?: AbortSignal) {
    if (this.welcome.protocol.minor < wire.REPOSITORY_HISTORY_MINOR
        || !this.supported.has(wire.REPOSITORY_HISTORY_FEATURE)
        || !this.welcome.features.includes(wire.REPOSITORY_HISTORY_FEATURE)) {
      throw new RemoteError({
        code: "invalid",
        message: "Repository history was not negotiated on this connection",
        missing_feature: { feature: wire.REPOSITORY_HISTORY_FEATURE, required_minor: wire.REPOSITORY_HISTORY_MINOR },
      });
    }
    const reply = await this.call({
      type: "thread_turn_diff",
      thread: input.thread,
      from: input.from,
      to: input.to,
      ...(input.ignoreWhitespace === undefined ? {} : { ignore_whitespace: input.ignoreWhitespace }),
    }, signal);
    if (reply.type !== "thread_turn_diff") throw new Error("Expected thread turn diff reply");
    return reply.diff;
  }
  private requireDocuments() {
    if (this.welcome.protocol.minor < wire.DOCUMENTS_MINOR || !this.supported.has(wire.DOCUMENTS_FEATURE) || !this.welcome.features.includes(wire.DOCUMENTS_FEATURE)) throw new Error("Document feature negotiation required");
  }
  private requireTelemetry() {
    if (this.featureNegotiated(wire.DIAGNOSTICS_TELEMETRY_V2_FEATURE, wire.DIAGNOSTICS_TELEMETRY_V2_MINOR)
      || this.featureNegotiated(wire.DIAGNOSTICS_TELEMETRY_FEATURE, wire.TELEMETRY_MINOR)) return;
    throw new RemoteError({
      code: "invalid",
      message: `Resource telemetry feature and minor ${wire.TELEMETRY_MINOR} required on actual connection`,
      missing_feature: { feature: wire.DIAGNOSTICS_TELEMETRY_FEATURE, required_minor: wire.TELEMETRY_MINOR },
    });
  }
  loopbackTunnelNegotiated(): boolean {
    return this.welcome.protocol.minor >= wire.LOOPBACK_TUNNEL_MINOR
      && this.supported.has(wire.LOOPBACK_TUNNEL_FEATURE)
      && this.welcome.features.includes(wire.LOOPBACK_TUNNEL_FEATURE);
  }
  stream(call: Call): Subscription {
    if (call.type === "watch_command_output" && call.display === false) {
      const { display, ...ordinary } = call;
      call = ordinary;
    }
    if (call.type === "watch" && call.detach_prompt === false) {
      const { detach_prompt, ...ordinary } = call;
      call = ordinary;
    }
    if (call.type === "watch" && call.after?.catalog_resume
        && (call.view !== "catalog" || !this.catalogWatchResumeNegotiated())) {
      const { environment, store_epoch, sequence } = call.after;
      call = { ...call, after: { environment, store_epoch, sequence } };
    }
    if (call.type === "workspace") {
      const error = this.projectOnboardingError(call.call);
      if (error) throw error;
    }
    if (requiresWorktreeOptions(call, this.projectsScratchNegotiated()) && !this.worktreeOptionsNegotiated()) throw worktreeOptionsMissing();
    if (call.type === "watch_resource_telemetry") this.requireTelemetry();
    if (call.type === "watch_document") this.requireDocuments();
    const usageLimitSources = call.type === "watch_usage_limit_sources";
    const optInError = this.optInCallError(call);
    if (optInError) throw optInError;
    const cloneWatch = call.type === "workspace" && call.call.type === "watch_project_clones";
    const issueSync = call.type === "workspace" && call.call.type === "watch_thread_issue_sync";
    if (issueSync && !this.issuesNegotiated()) {
      throw new RemoteError({ code: "invalid", message: "Issues were not negotiated",
        missing_feature: { feature: wire.ISSUES_FEATURE, required_minor: wire.ISSUES_MINOR } });
    }
    const themes = call.type === "watch_environment_themes";
    const tunnelFrame = call.type === "watch_loopback_tunnel" ? "loopback_tunnel_state"
      : call.type === "watch_port_forward_leases" ? "port_forward_lease_update" : undefined;
    if (tunnelFrame && !this.loopbackTunnelNegotiated()) throw missingLoopbackTunnel();
    const terminals = call.type === "watch_terminals";
    if (terminals && !this.terminalLifecycleNegotiated()) throw missingTerminalLifecycle();
    if (themes && !this.environmentThemesNegotiated()) throw missingEnvironmentThemes();
    if (call.type === "watch_command_output" && !this.commandOutputNegotiated()) throw new Error("Command output feature negotiation required");
    if (call.type === "watch_prompt_suggestion" && (this.welcome.protocol.minor < wire.STREAMING_MINOR || ![wire.PROVIDER_INSTANCES_FEATURE, wire.STREAMING_FEATURE, wire.PROMPT_SUGGESTIONS_FEATURE].every(f => this.welcome.features.includes(f)))) throw new Error("Prompt suggestion feature negotiation required");
    if (call.type === "watch_startup_phase" && !this.providerStartupPhaseNegotiated()) {
      throw new RemoteError({
        code: "invalid",
        message: "Provider startup phase was not negotiated on this connection",
        missing_feature: { feature: wire.PROVIDER_STARTUP_PHASE_FEATURE, required_minor: wire.PROVIDER_STARTUP_PHASE_MINOR },
      });
    }
    const id = this.allocate();
    if (call.type === "watch_startup_phase") this.startupPhaseStreams.set(id, call.thread);
    if (themes) this.themeStreams.add(id);
    const environmentName = call.type === "watch_environment_name";
    if (environmentName) this.environmentNameStreams.add(id);
    const environmentMachine = call.type === "watch_environment_machine";
    if (environmentMachine) this.environmentMachineStreams.add(id);
    const access = call.type === "watch_access";
    if (access) this.accessStreams.add(id);
    const guestShares = call.type === "watch_guest_shares";
    if (guestShares) this.guestShareStreams.add(id);
    if (call.type === "watch_desktop_updates") this.desktopUpdateStreams.add(id);
    if (call.type === "watch_daemon_update") this.daemonUpdateStreams.add(id);
    if (usageLimitSources) this.usageLimitSourceStreams.add(id);
    if (cloneWatch) this.workspaceStreams.set(id, "project_clones_item");
    if (issueSync) this.workspaceStreams.set(id, "thread_issue_sync_item");
    if (call.type === "preview_host_attach") this.previewStreams.set(id, "attaching");
    if (tunnelFrame) this.tunnelStreams.set(id, tunnelFrame);
    if (call.type === "watch_resource_telemetry") this.telemetryStreams.add(id);
    if (call.type === "watch_document") this.documentStreams.set(id, { namespace: call.namespace, revision: null });
    if (call.type === "watch_prompt_suggestion") this.suggestionStreams.add(id);
    if (call.type === "watch_command_output") this.commandStreams.set(id, call.display ? "display" : "initial");
    let watch: WatchState | undefined;
    const sub = new Subscription(async () => {
      if (watch?.phase === "recovering") { watch.phase = "cancelled"; this.pending.delete(watch.id); return; }
      if (watch) watch.phase = "cancelled";
      if (this.documentStreams.has(id)) return this.cancelDocument(id);
      this.watches.delete(watch?.id ?? id);
      if (this.previewStreams.delete(id) || this.tunnelStreams.delete(id)) { this.retired.add(id); this.pending.delete(id); }
      if (this.themeStreams.delete(id)) { this.retired.add(id); this.pending.delete(id); }
      if (this.environmentNameStreams.delete(id)) { this.retired.add(id); this.pending.delete(id); }
      if (this.environmentMachineStreams.delete(id)) { this.retired.add(id); this.pending.delete(id); }
      if (this.accessStreams.delete(id)) { this.retired.add(id); this.pending.delete(id); }
      if (this.guestShareStreams.delete(id) || this.desktopUpdateStreams.delete(id) || this.daemonUpdateStreams.delete(id)) { this.retired.add(id); this.pending.delete(id); }
      if (this.telemetryStreams.delete(id)) { this.retired.add(id); this.pending.delete(id); }
      if (this.usageLimitSourceStreams.delete(id)) { this.retired.add(id); this.pending.delete(id); }
      if (this.startupPhaseStreams.delete(id)) { this.retired.add(id); this.pending.delete(id); }
      if (this.suggestionStreams.delete(id)) { this.retired.add(id); this.pending.delete(id); }
      if (this.commandStreams.delete(id)) { this.retired.add(id); this.pending.delete(id); }
      if (this.workspaceStreams.delete(id)) { this.retired.add(id); this.pending.delete(id); }
      await this.send({ frame: "cancel", body: { id: watch?.id ?? id } });
    }, call.type === "preview_host_attach" ? 9 : themes ? 4 : tunnelFrame || cloneWatch || issueSync ? 64 : call.type === "watch_command_output" ? 1 : call.type === "watch_startup_phase" ? 16 : Infinity,
    terminals || usageLimitSources || environmentName || environmentMachine || access || guestShares || call.type === "watch_prompt_suggestion" || call.type === "watch_resource_telemetry" || (call.type === "watch_command_output" && !!call.display),
    call.type === "preview_host_attach" ? () => new Error("Preview host fell behind")
      : cloneWatch ? () => new Error("Project clone watch lagged; subscribe again for a reset")
      : issueSync ? () => new Error("Linked issue sync fell behind. Open a new subscription.")
      : tunnelFrame ? () => new Error("Loopback tunnel watch lagged") : themes ? item => {
      if (item.frame !== "environment_themes") return new Error("Expected environment themes update");
      return new RemoteError({
        code: "unavailable",
        message: "Environment theme watch lagged",
        environment_theme_refusal: { type: "lagged", revision: item.body.update.revision },
      });
    } : call.type === "watch_startup_phase" ? () => new Error("Provider startup phase watch lagged") : undefined);
    if (call.type === "watch") { watch = { phase: "watching", id, call, sub }; this.watches.set(id, watch); }
    this.pending.set(id, sub);
    this.send({ frame: "call", body: { id, call } }).catch(error => {
      this.pending.delete(id); this.themeStreams.delete(id); this.environmentNameStreams.delete(id); this.environmentMachineStreams.delete(id); this.accessStreams.delete(id); this.guestShareStreams.delete(id); this.desktopUpdateStreams.delete(id); this.daemonUpdateStreams.delete(id); this.workspaceStreams.delete(id); this.previewStreams.delete(id); this.tunnelStreams.delete(id); this.documentStreams.delete(id); this.startupPhaseStreams.delete(id); this.commandStreams.delete(id); sub.end(error);
    });
    return sub;
  }
  private cancelDocument(id: number) {
    // Retire before sending: queued changes and even a synchronous End can still arrive.
    this.documentStreams.delete(id); this.pending.delete(id); this.retired.add(id);
    return this.send({ frame: "cancel", body: { id } });
  }
  private allocate() {
    if (!Number.isSafeInteger(this.nextId)) throw new Error("Call IDs exhausted");
    return this.nextId++;
  }
  private receive(raw: unknown) {
    try {
      if (new TextEncoder().encode(JSON.stringify(raw)).byteLength > this.welcome.max_frame_bytes) throw new Error("Frame exceeds negotiated limit");
      let frame = this.codec.decodeServer(raw);
      if ("id" in frame.body && this.retired.has(frame.body.id)) {
        if (frame.frame === "end" || frame.frame === "error") this.retired.delete(frame.body.id);
        return;
      }
      // Drop a cancelled unary call's late reply or error without failing the connection.
      if ((frame.frame === "reply" || frame.frame === "error") && (this.cancelledWorkspace.delete(frame.body.id) ||
          (!this.pending.has(frame.body.id) && frame.body.id >= 1 && frame.body.id <= this.cancelledWorkspaceEvicted))) return;
      if (frame.frame === "fatal") throw new ConnectionFatalError(frame.body.error);
      if (!("id" in frame.body)) throw new Error("Unexpected handshake frame");
      const pending = this.pending.get(frame.body.id);
      if (!pending) throw new Error("Unknown call ID");
      const watch = this.watches.get(frame.body.id);
      if (frame.frame === "preview_host_attached" || frame.frame === "preview_automation_request") {
        const expected = frame.frame === "preview_host_attached" ? "attaching" : "attached";
        if (this.previewStreams.get(frame.body.id) !== expected || !(pending instanceof Subscription)) {
          throw new Error("Invalid preview host stream binding");
        }
        this.previewStreams.set(frame.body.id, "attached");
        pending.push(frame);
        return;
      }
      if (this.previewStreams.has(frame.body.id) && frame.frame !== "error" && frame.frame !== "end") {
        throw new Error("Unexpected preview host frame");
      }
      if (frame.frame === "loopback_tunnel_state" || frame.frame === "port_forward_lease_update") {
        if (this.tunnelStreams.get(frame.body.id) !== frame.frame || !(pending instanceof Subscription)) {
          throw new Error("Invalid loopback tunnel stream binding");
        }
        pending.push(frame);
        return;
      }
      if (frame.frame === "environment_themes") {
        if (!this.themeStreams.has(frame.body.id) || !(pending instanceof Subscription)) throw new Error("Invalid environment theme stream binding");
        pending.push(frame); return;
      }
      if (frame.frame === "environment_name") {
        if (!this.environmentNameStreams.has(frame.body.id) || !(pending instanceof Subscription)) throw new Error("Invalid environment name stream binding");
        pending.push(frame); return;
      }
      if (frame.frame === "environment_machine") {
        if (!this.environmentMachineStreams.has(frame.body.id) || !(pending instanceof Subscription)) throw new Error("Invalid environment machine stream binding");
        pending.push(frame); return;
      }
      if (frame.frame === "access_changed") {
        if (!this.accessStreams.has(frame.body.id) || !(pending instanceof Subscription)) throw new Error("Invalid access stream binding");
        pending.push(frame); return;
      }
      if (frame.frame === "guest_shares") {
        if (!this.guestShareStreams.has(frame.body.id) || !(pending instanceof Subscription)) throw new Error("Invalid guest share stream binding");
        pending.push(frame); return;
      }
      if (frame.frame === "desktop_update_event") {
        if (!this.desktopUpdateStreams.has(frame.body.id) || !(pending instanceof Subscription)) throw new Error("Invalid desktop update stream binding");
        pending.push(frame); return;
      }
      if (frame.frame === "daemon_update_state") {
        if (!this.daemonUpdateStreams.has(frame.body.id) || !(pending instanceof Subscription)) throw new Error("Invalid daemon update stream binding");
        pending.push(frame); return;
      }
      if (frame.frame === "document_changed") {
        const state = this.documentStreams.get(frame.body.id);
        const change = frame.body.change;
        if (!state || !(pending instanceof Subscription) || state.namespace !== change.namespace) throw new Error("Invalid document stream binding");
        if (state.revision !== null && change.revision !== state.revision + 1) {
          pending.end(new DocumentWatchGapError(state.namespace, state.revision + 1, change.revision));
          void this.cancelDocument(frame.body.id).catch(() => {});
          return;
        }
        state.revision = change.revision; pending.push(frame); return;
      }
      if (frame.frame === "usage_limit_sources_item") {
        if (!this.usageLimitSourceStreams.has(frame.body.id) || !(pending instanceof Subscription)) {
          throw new Error("Invalid usage limit source stream binding");
        }
        pending.push(frame);
        return;
      }
      if (frame.frame === "resource_telemetry") {
        if (!this.telemetryStreams.has(frame.body.id) || !(pending instanceof Subscription)) throw new Error("Invalid resource telemetry binding");
        pending.push(frame); return;
      }
      if (frame.frame === "startup_phase") {
        if (this.startupPhaseStreams.get(frame.body.id) !== frame.body.thread
          || frame.body.environment !== this.welcome.environment
          || frame.body.store_epoch !== this.welcome.store_epoch
          || !(pending instanceof Subscription)) {
          throw new Error("Invalid startup phase binding");
        }
        pending.push(frame);
        return;
      }
      if (frame.frame === "prompt_suggestion") {
        if (!this.suggestionStreams.has(frame.body.id) || frame.body.environment !== this.welcome.environment || frame.body.store_epoch !== this.welcome.store_epoch || !(pending instanceof Subscription)) throw new Error("Invalid prompt suggestion binding");
        pending.push(frame); return;
      }
      if (frame.frame === "command_output") {
        const mode = this.commandStreams.get(frame.body.id);
        if (!mode || frame.body.environment !== this.welcome.environment || frame.body.store_epoch !== this.welcome.store_epoch ||
            (mode !== "raw" && frame.body.output.kind !== "replace")) throw new Error("Invalid command output binding or base");
        if (mode === "initial") this.commandStreams.set(frame.body.id, "raw");
        if (!(pending instanceof Subscription)) throw new Error("Command output for unary call");
        pending.push(frame);
        if (!frame.body.output.running) { pending.end(); this.commandStreams.delete(frame.body.id); this.pending.delete(frame.body.id); }
        return;
      }
      if (frame.frame === "text_item") {
        if (!watch || !this.welcome.features.includes(wire.TEXT_APPEND_FEATURE) || this.welcome.protocol.minor < wire.TEXT_APPEND_MINOR) throw new Error("Unnegotiated text append");
        const changes = [];
        for (const change of frame.body.changes) {
          if (change.type === "full") {
            changes.push(change.change);
            if (change.change.type === "message") watch.base = { message: change.change.value, bytes: new TextEncoder().encode(change.change.value.text).length };
          } else {
            const base = watch.base;
            const old = base?.message;
            if (!old || old.id !== change.message || old.thread !== change.thread || old.revision !== change.previous_revision || change.revision <= old.revision || base.bytes !== change.offset) {
              this.resubscribe(watch); return;
            }
            const value = { ...old, text: old.text + change.text, revision: change.revision };
            watch.base = { message: value, bytes: change.offset + new TextEncoder().encode(change.text).length };
            changes.push({ type: "message" as const, value });
          }
        }
        frame = { frame: "item", body: { id: frame.body.id, update: { type: "changes", through: frame.body.through, changes } } };
      } else if (frame.frame === "item" && watch) {
        const update = frame.body.update;
        const cursor = update.type === "changes" ? update.through
          : update.type === "catalog_pages_end" ? update.cursor : update.snapshot.cursor;
        const resumable = watch.call.view === "catalog" && this.catalogWatchResumeNegotiated();
        if (cursor.catalog_resume && !resumable) {
          throw new Error("Unnegotiated catalog resume cursor");
        }
        switch (update.type) {
          case "reset":
            watch.base = undefined;
            if (resumable && this.activeCatalogNegotiated() && cursor.catalog_resume) {
              throw new Error("Premature catalog resume cursor");
            }
            if (resumable) watch.catalogBase = cursor;
            if (watch.call.view === "catalog" && this.activeCatalogNegotiated()) {
              watch.catalogCursor = update.snapshot.cursor;
            }
            break;
          case "changes":
            if (watch.catalogCursor) throw new Error("Catalog changes arrived before the end of pages");
            if (resumable) {
              const after = watch.call.after;
              const base = watch.catalogBase ?? (after?.catalog_resume ? after : undefined);
              if (!base || base.environment !== cursor.environment || base.store_epoch !== cursor.store_epoch
                  || cursor.sequence < base.sequence || (cursor.sequence === base.sequence && update.changes.length !== 0)) {
                throw new Error("Invalid catalog replay cursor");
              }
              watch.catalogBase = cursor;
            }
            for (const change of update.changes) {
              if (change.type === "message") watch.base = { message: change.value, bytes: new TextEncoder().encode(change.value.text).length };
            }
            break;
          case "catalog_page":
          case "catalog_pages_end": {
            const cursor = update.type === "catalog_page" ? update.snapshot.cursor : update.cursor;
            if (update.type === "catalog_page" && cursor.catalog_resume) {
              throw new Error("Premature catalog resume cursor");
            }
            const reset = watch.catalogCursor;
            if (!reset || cursor.environment !== reset.environment || cursor.store_epoch !== reset.store_epoch || cursor.sequence !== reset.sequence) {
              throw new Error("Invalid catalog continuation cursor");
            }
            if (update.type === "catalog_pages_end") watch.catalogCursor = undefined;
            break;
          }
        }
      }
      if (frame.frame === "project_clones_item" || frame.frame === "thread_issue_sync_item") {
        if (this.workspaceStreams.get(frame.body.id) !== frame.frame || !(pending instanceof Subscription)) throw new Error("Invalid workspace stream binding");
        pending.push(frame); return;
      }
      if (frame.frame === "item" || frame.frame === "workspace_item" || frame.frame === "terminal_item" || frame.frame === "terminal_activity" || frame.frame === "terminal_list_changed") {
        if (!(pending instanceof Subscription)) throw new Error("Item for unary call");
        pending.push(frame); return;
      }
      if (frame.frame === "error") {
        const error = new RemoteError(frame.body.error);
        if (pending instanceof Subscription) pending.end(error); else pending.reject(error);
      } else if (frame.frame === "end" && pending instanceof Subscription) {
        pending.end(frame.body.reason.type === "error" ? new RemoteError(frame.body.reason.error) : frame.body.reason.type === "cancelled" || frame.body.reason.type === "shutdown" ? undefined : new Error(JSON.stringify(frame.body.reason)));
      } else if (frame.frame === "reply" && !(pending instanceof Subscription)) pending.resolve(frame.body.reply);
      else throw new Error("Unexpected call response");
      this.watches.delete(frame.body.id);
      this.themeStreams.delete(frame.body.id);
      this.environmentNameStreams.delete(frame.body.id);
      this.environmentMachineStreams.delete(frame.body.id);
      this.accessStreams.delete(frame.body.id);
      this.guestShareStreams.delete(frame.body.id);
      this.desktopUpdateStreams.delete(frame.body.id);
      this.daemonUpdateStreams.delete(frame.body.id);
      this.workspaceStreams.delete(frame.body.id);
      this.previewStreams.delete(frame.body.id);
      this.tunnelStreams.delete(frame.body.id);
      this.documentStreams.delete(frame.body.id);
      this.telemetryStreams.delete(frame.body.id);
      this.usageLimitSourceStreams.delete(frame.body.id);
      this.suggestionStreams.delete(frame.body.id);
      this.startupPhaseStreams.delete(frame.body.id);
      this.commandStreams.delete(frame.body.id);
      this.pending.delete(frame.body.id);
    } catch (error) { this.fail(error instanceof Error ? error : new Error(String(error))); void closeAfterFailure(this.transport); }
  }
  private resubscribe(watch: WatchState) {
    const old = watch.id;
    this.watches.delete(old); this.retired.add(old);
    watch.phase = "recovering"; watch.base = undefined; watch.catalogCursor = undefined; watch.catalogBase = undefined;
    watch.call = { ...watch.call, after: null };
    void this.send({ frame: "cancel", body: { id: old } })
      .then(() => {
        if (watch.phase !== "recovering" || this.closed) return;
        this.pending.delete(old);
        watch.phase = "watching"; watch.id = this.allocate();
        this.pending.set(watch.id, watch.sub); this.watches.set(watch.id, watch);
        return this.send({ frame: "call", body: { id: watch.id, call: watch.call } });
      })
      .catch(error => { this.fail(error instanceof Error ? error : new Error(String(error))); void closeAfterFailure(this.transport); });
  }
  private fail(error: Error) {
    this.usageLimitSourceStreams.clear();
    this.previewStreams.clear(); this.tunnelStreams.clear(); this.themeStreams.clear(); this.environmentNameStreams.clear(); this.environmentMachineStreams.clear(); this.accessStreams.clear(); this.guestShareStreams.clear(); this.desktopUpdateStreams.clear(); this.daemonUpdateStreams.clear(); this.workspaceStreams.clear(); this.watches.clear(); this.retired.clear(); this.cancelledWorkspace.clear(); this.cancelledWorkspaceEvicted = 0; this.commandStreams.clear(); this.suggestionStreams.clear(); this.startupPhaseStreams.clear(); this.documentStreams.clear();
    this.closed = true;
    this.removers.splice(0).forEach(remove => remove());
    for (const pending of this.pending.values()) { if (pending instanceof Subscription) pending.end(error); else pending.reject(error); }
    this.pending.clear();
  }
  async close() { this.fail(new Error("Client closed")); await this.transport.close(); }
}

function abortReason(signal?: AbortSignal): Error {
  if (signal?.reason !== undefined) {
    return signal.reason as Error;
  }
  if (typeof DOMException !== "undefined") {
    return new DOMException("The operation was aborted.", "AbortError");
  }
  const error = new Error("The operation was aborted.");
  error.name = "AbortError";
  return error;
}

/** Waits for `queue` to call this turn; aborting `signal` leaves the queue at once, without a turn. */
export function queueTurn(queue: (() => void)[], signal?: AbortSignal): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(abortReason(signal));
    const leave = () => {
      const at = queue.indexOf(turn);
      if (at >= 0) queue.splice(at, 1);
      reject(abortReason(signal));
    };
    const turn = () => {
      signal?.removeEventListener("abort", leave);
      resolve();
    };
    queue.push(turn);
    signal?.addEventListener("abort", leave, { once: true });
  });
}

function requiresLoopbackTunnel(call: Call): boolean {
  return call.type === "loopback_tunnel_state" || call.type === "set_loopback_tunnel"
    || call.type === "port_forward_open" || call.type === "port_forward_close"
    || call.type === "port_forward_probe";
}

function missingLoopbackTunnel(): RemoteError {
  return new RemoteError({
    code: "invalid",
    message: "Loopback tunnel feature required on this connection",
    missing_feature: { feature: wire.LOOPBACK_TUNNEL_FEATURE, required_minor: wire.LOOPBACK_TUNNEL_MINOR },
  });
}

/** Declare before connecting to receive snapshot completion changes on thread watches. */
export function withSnapshotChanges(hello: Hello): Hello {
  return { ...hello, supported_features: [...new Set([...(hello.supported_features ?? []), wire.SNAPSHOT_CHANGES_FEATURE])] };
}

function executionEnablesCopilotTools(value: Record<string, unknown>): boolean {
  return (typeof value.task_tools === "string" && value.task_tools !== "disabled")
    || value.worktree_reads === true || value.pull_request_reads === true || value.pull_request_writes === true
    || value.issue_tools === true || value.schedule_tools === true || value.workflow_tools === true || value.browser_tools === true;
}

const enabledTaskTools = (value: unknown): boolean => {
  if (Array.isArray(value)) return value.some(enabledTaskTools);
  if (value === null || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return executionEnablesCopilotTools(record) || Object.values(record).some(enabledTaskTools);
};
/** A Copilot execution, anywhere in a call, whose task tools are enabled, or a task targeting Copilot from a parent with tools: its child inherits them. */
const copilotTaskTools = (value: unknown): boolean => {
  if (Array.isArray(value)) return value.some(copilotTaskTools);
  if (value === null || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  const target = record.target as Record<string, unknown> | undefined;
  return (record.kind === "copilot" && executionEnablesCopilotTools(record))
    || (target !== null && typeof target === "object" && target.provider === "copilot" && enabledTaskTools(record.request))
    || Object.values(record).some(copilotTaskTools);
};

function requiresCopilotParity(command: Command): boolean {
  const execution = command.type === "send_file_context" || command.type === "enqueue_file_context" || command.type === "continue_run"
    ? command.execution
    : command.type === "restart_turn" ? command.replacement.execution : null;
  if (execution?.provider !== "common" || execution.execution.kind !== "copilot") return false;
  if (command.type === "continue_run") return true;
  const context = fileContextOf(command);
  return context !== null &&
    (context.files.length > 0 || (context.attachments?.length ?? 0) > 0 || (context.terminals?.length ?? 0) > 0);
}

/** The captured context a turn, queue edit or steer carries, as gupd's `Command::file_contexts`. */
export function fileContextOf(command: Command): FileContexts | null {
  switch (command.type) {
    case "send_file_context":
    case "enqueue_file_context":
      return command.context;
    case "edit_queued_context":
    case "steer":
      return command.context ?? null;
    case "restart_turn":
      return command.replacement.context ?? null;
    default:
      return null;
  }
}

function missingEnvironmentThemes(): RemoteError {
  return new RemoteError({
    code: "invalid",
    message: "Environment themes were not negotiated on this connection",
    missing_feature: { feature: wire.ENVIRONMENT_THEMES_FEATURE, required_minor: wire.ENVIRONMENT_THEMES_MINOR },
  });
}

function missingEnvironmentThemePublish(): RemoteError {
  return new RemoteError({
    code: "invalid",
    message: "Environment theme publication was not negotiated on this connection",
    missing_feature: { feature: wire.ENVIRONMENT_THEME_PUBLISH_FEATURE, required_minor: wire.ENVIRONMENT_THEME_PUBLISH_MINOR },
  });
}

function requiresWorktreeSetupRecord(call: Call): boolean {
  if (call.type === "workspace") {
    return ["begin_worktree_setup", "worktree_setup", "run_worktree_setup_script", "abort_worktree_setup"].includes(call.call.type);
  }
  return call.type === "submit" && call.command.command.type === "create_branch" && call.command.command.upstream != null;
}

function worktreeOptionsMissing() {
  return new RemoteError({ code: "invalid", message: "Worktree options were not negotiated", missing_feature: { feature: wire.WORKTREE_OPTIONS_FEATURE, required_minor: wire.WORKTREE_OPTIONS_MINOR } });
}

function requiresWorktreeOptions(call: Call, scratchNegotiated: boolean): boolean {
  if (call.type === "workspace") {
    if (call.call.type === "create_linked_worktree_conversation") return !scratchNegotiated;
    return ["linked_worktree_target", "remote_branches", "cancel_worktree_creation", "watch_projects"].includes(call.call.type);
  }
  if (call.type !== "submit") return false;
  const command = call.command.command;
  switch (command.type) {
    case "create_linked_worktree_conversation":
      return !scratchNegotiated;
    case "sync_git":
      return command.sync.type === "fetch_branch";
    case "create_worktree_conversation":
      return command.base_ref?.startsWith("refs/remotes/") === true;
    case "replace_conversation_checkout":
      return command.checkout?.base_ref?.startsWith("refs/remotes/") === true;
    default:
      return false;
  }
}

/** Build the exact answer target from the parent snapshot and its projected child request. */
export function childApprovalTarget(scope: Pick<Welcome, "environment" | "store_epoch">, parent: string, request: ChildRequest): ChildApprovalTarget {
  return {
    environment: scope.environment,
    store_epoch: scope.store_epoch,
    parent,
    child: request.thread,
    run: request.run,
    request: request.id,
    session_epoch: request.session_epoch,
  };
}
function projectClonesV2Missing(): RemoteError {
  return new RemoteError({
    code: "invalid",
    message: "Project clones v2 was not negotiated on this connection",
    missing_feature: { feature: wire.PROJECT_CLONES_V2_FEATURE, required_minor: wire.PROJECT_CLONES_V2_MINOR },
  });
}

function requiresProjectCloneTracker(call: Extract<Call, { type: "workspace" }>["call"]): boolean {
  switch (call.type) {
    case "project_clones":
    case "watch_project_clone":
    case "control_project_clone":
      return true;
    case "observe_project_destination":
      return call.intent === "create_directory";
    case "submit_project_onboarding":
      return ["create_directory", "initialize_git", "clone_tracked"].includes(call.request.action.type);
    default:
      return false;
  }
}
