export type AgentState = null | "thinking" | "listening" | "talking";

export type TranscriptMessage = {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
};

