// Code generated from the Gups wire contract. DO NOT EDIT.

package gups

import "encoding/json"

const SDKVersion = "0.1.1-nightly.20261229.91"
const ProtocolMinor = 245
const ProtocolMajor = 6
const MaxFrame = 16777216
const MaxRequest = 4194304
const WSProtocol = "gups.v1"

var defaultFeatures = []string{
	"providers.copilot.v1",
	"providers.copilot.reads.v1",
	"providers.copilot.parity.v1",
	"providers.antigravity.v1",
	"turns.receipts.v1",
	"wire.identity_strings.v1",
	"wire.identity_strings.v2",
}

type Version struct {
	Major uint16 `json:"major"`
	Minor uint16 `json:"minor"`
}

type Welcome struct {
	ComputerName         *string         `json:"computer_name,omitempty"`
	CoreHead             *string         `json:"core_head,omitempty"`
	CoreSchema           *int64          `json:"core_schema,omitempty"`
	Environment          string          `json:"environment"`
	EnvironmentName      *string         `json:"environment_name,omitempty"`
	Features             []string        `json:"features"`
	InstanceID           *string         `json:"instance_id,omitempty"`
	Machine              json.RawMessage `json:"machine,omitempty"`
	ManagedBy            *string         `json:"managed_by,omitempty"`
	MaxFrameBytes        uint64          `json:"max_frame_bytes"`
	MaxRequestBytes      uint64          `json:"max_request_bytes"`
	PageRecords          uint64          `json:"page_records"`
	Permissions          []string        `json:"permissions,omitempty"`
	Protocol             Version         `json:"protocol"`
	ReadBudgetBytes      uint64          `json:"read_budget_bytes"`
	Scopes               []string        `json:"scopes"`
	ScratchWorkspaceRoot *string         `json:"scratch_workspace_root,omitempty"`
	Server               string          `json:"server"`
	StoreEpoch           string          `json:"store_epoch"`
}

type Cursor struct {
	CatalogResume *string `json:"catalog_resume,omitempty"`
	Environment   string  `json:"environment"`
	Sequence      uint64  `json:"sequence"`
	StoreEpoch    string  `json:"store_epoch"`
}

type Position struct {
	ID      string `json:"id"`
	Ordinal uint64 `json:"ordinal"`
}

type Project struct {
	ID        string          `json:"id"`
	Lifecycle json.RawMessage `json:"lifecycle,omitempty"`
	Name      string          `json:"name"`
	Ordinal   *uint64         `json:"ordinal,omitempty"`
	Root      string          `json:"root"`
	Scripts   json.RawMessage `json:"scripts,omitempty"`
}

type Thread struct {
	Agent     ConversationAgent `json:"agent"`
	ID        string            `json:"id"`
	Lifecycle json.RawMessage   `json:"lifecycle,omitempty"`
	Ordinal   *uint64           `json:"ordinal,omitempty"`
	Project   string            `json:"project"`
	Title     string            `json:"title"`
	Usage     json.RawMessage   `json:"usage,omitempty"`
}

type ConversationAgent struct {
	NativeSession json.RawMessage `json:"native_session,omitempty"`
	Provider      string          `json:"provider"`
}

type Message struct {
	Author          json.RawMessage `json:"author,omitempty"`
	CreatedAtMs     *uint64         `json:"created_at_ms,omitempty"`
	DelegatedWake   json.RawMessage `json:"delegated_wake,omitempty"`
	Details         json.RawMessage `json:"details,omitempty"`
	ID              string          `json:"id"`
	Inherited       json.RawMessage `json:"inherited,omitempty"`
	NativeItem      *string         `json:"native_item,omitempty"`
	NoticeTitle     *string         `json:"notice_title,omitempty"`
	Ordinal         *uint64         `json:"ordinal,omitempty"`
	Origin          json.RawMessage `json:"origin,omitempty"`
	PullRequestWake json.RawMessage `json:"pull_request_wake,omitempty"`
	Revision        uint64          `json:"revision"`
	Role            string          `json:"role"`
	Run             string          `json:"run"`
	SignIn          json.RawMessage `json:"sign_in,omitempty"`
	Status          json.RawMessage `json:"status,omitempty"`
	Streaming       *bool           `json:"streaming,omitempty"`
	Text            string          `json:"text"`
	Thread          string          `json:"thread"`
	UpdatedAtMs     *uint64         `json:"updated_at_ms,omitempty"`
}

type Snapshot struct {
	Approvals       []json.RawMessage `json:"approvals"`
	Children        json.RawMessage   `json:"children,omitempty"`
	Cursor          Cursor            `json:"cursor"`
	Elicitations    []json.RawMessage `json:"elicitations,omitempty"`
	LiveSession     json.RawMessage   `json:"live_session,omitempty"`
	Messages        []Message         `json:"messages"`
	NativeGoal      json.RawMessage   `json:"native_goal,omitempty"`
	Projects        []Project         `json:"projects"`
	ProviderCleanup []json.RawMessage `json:"provider_cleanup,omitempty"`
	Questions       []json.RawMessage `json:"questions,omitempty"`
	Queue           json.RawMessage   `json:"queue,omitempty"`
	QueueOmitted    *bool             `json:"queue_omitted,omitempty"`
	RetainedSession json.RawMessage   `json:"retained_session,omitempty"`
	Runs            []json.RawMessage `json:"runs"`
	SecretRequests  []json.RawMessage `json:"secret_requests,omitempty"`
	Sidebar         json.RawMessage   `json:"sidebar,omitempty"`
	Threads         []Thread          `json:"threads"`
	TurnControl     json.RawMessage   `json:"turn_control,omitempty"`
	View            json.RawMessage   `json:"view"`
	Window          json.RawMessage   `json:"window"`
}

type Update struct {
	Changes  []json.RawMessage `json:"changes,omitempty"`
	Cursor   *Cursor           `json:"cursor,omitempty"`
	Snapshot *Snapshot         `json:"snapshot,omitempty"`
	Through  *Cursor           `json:"through,omitempty"`
	Type     string            `json:"type"`
}

type CommandEnvelope struct {
	Command json.RawMessage `json:"command"`
	ID      string          `json:"id"`
}

type Receipt struct {
	Command string         `json:"command"`
	Cursor  Cursor         `json:"cursor"`
	Outcome CommandOutcome `json:"outcome"`
}

type CommandOutcome struct {
	Reason  json.RawMessage `json:"reason,omitempty"`
	Refusal json.RawMessage `json:"refusal,omitempty"`
	Type    string          `json:"type"`
}

type ApiError struct {
	ActionRefusal           json.RawMessage `json:"action_refusal,omitempty"`
	Code                    string          `json:"code"`
	DeviceRenewalRefusal    json.RawMessage `json:"device_renewal_refusal,omitempty"`
	DocumentRefusal         json.RawMessage `json:"document_refusal,omitempty"`
	EnvironmentThemeRefusal json.RawMessage `json:"environment_theme_refusal,omitempty"`
	ExtensionRefusal        json.RawMessage `json:"extension_refusal,omitempty"`
	IssueUnavailable        json.RawMessage `json:"issue_unavailable,omitempty"`
	McpAppRefusal           json.RawMessage `json:"mcp_app_refusal,omitempty"`
	Message                 string          `json:"message"`
	MissingFeature          json.RawMessage `json:"missing_feature,omitempty"`
	ProjectRefusal          json.RawMessage `json:"project_refusal,omitempty"`
	PullRequestRefusal      json.RawMessage `json:"pull_request_refusal,omitempty"`
	SecretRequestFailure    json.RawMessage `json:"secret_request_failure,omitempty"`
	ShutdownRefusal         json.RawMessage `json:"shutdown_refusal,omitempty"`
	SourceControlRefusal    json.RawMessage `json:"source_control_refusal,omitempty"`
	TerminalOpenRefusal     json.RawMessage `json:"terminal_open_refusal,omitempty"`
}

type CreateConversation struct {
	Project  string `json:"project"`
	Provider string `json:"provider"`
	Thread   string `json:"thread"`
	Title    string `json:"title"`
}

func (cmd CreateConversation) Envelope(id string) (CommandEnvelope, error) {
	raw, err := json.Marshal(struct {
		Type string `json:"type"`
		CreateConversation
	}{"create_conversation", cmd})
	return CommandEnvelope{ID: id, Command: raw}, err
}

type RenameConversation struct {
	ExpectedRevision uint64 `json:"expected_revision"`
	Project          string `json:"project"`
	Thread           string `json:"thread"`
	Title            string `json:"title"`
}

func (cmd RenameConversation) Envelope(id string) (CommandEnvelope, error) {
	raw, err := json.Marshal(struct {
		Type string `json:"type"`
		RenameConversation
	}{"rename_conversation", cmd})
	return CommandEnvelope{ID: id, Command: raw}, err
}

type SendTurn struct {
	Checkpoint      string          `json:"checkpoint"`
	Execution       json.RawMessage `json:"execution"`
	ExpectedBinding json.RawMessage `json:"expected_binding,omitempty"`
	Message         string          `json:"message"`
	Run             string          `json:"run"`
	Text            string          `json:"text"`
	Thread          string          `json:"thread"`
}

func (cmd SendTurn) Envelope(id string) (CommandEnvelope, error) {
	raw, err := json.Marshal(struct {
		Type string `json:"type"`
		SendTurn
	}{"send_turn", cmd})
	return CommandEnvelope{ID: id, Command: raw}, err
}

type Stop struct {
	ObservedRun string `json:"observed_run"`
	Thread      string `json:"thread"`
}

func (cmd Stop) Envelope(id string) (CommandEnvelope, error) {
	raw, err := json.Marshal(struct {
		Type string `json:"type"`
		Stop
	}{"stop", cmd})
	return CommandEnvelope{ID: id, Command: raw}, err
}
