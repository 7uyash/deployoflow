export interface NodePort {
  id: string;
  label: string;
  type: "string" | "number" | "boolean" | "any";
}

export interface Node {
  id: string;
  type: "build" | "push" | "deploy" | "logs" | "environment" | "secrets" | "trigger" | "action" | "condition";
  title: string;
  icon: string;
  x: number;
  y: number;
  inputs?: NodePort[];
  outputs?: NodePort[];
  data?: Record<string, any>; // Node-specific configuration
  collapsed?: boolean;
  status?: "idle" | "pending" | "running" | "success" | "error";
}

export interface Connection {
  id: string;
  sourceNodeId: string;
  sourcePortId: string;
  targetNodeId: string;
  targetPortId: string;
}

export interface Graph {
  nodes: Node[];
  connections: Connection[];
}

