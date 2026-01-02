import { useState, useCallback } from "react";
import { Node, Connection, Graph } from "../types/graph";

// Default node definitions with ports
const createDefaultNode = (type: Node["type"], x: number, y: number): Node => {
  const base: Partial<Node> = {
    x,
    y,
    collapsed: false,
    status: "idle",
  };

  switch (type) {
    case "build":
      return {
        ...base,
        id: `build-${Date.now()}`,
        type: "build",
        title: "Build Image",
        icon: "🧱",
        inputs: [],
        outputs: [{ id: "image", label: "Image", type: "any" }],
      } as Node;

    case "push":
      return {
        ...base,
        id: `push-${Date.now()}`,
        type: "push",
        title: "Push to Registry",
        icon: "📦",
        inputs: [{ id: "image", label: "Image", type: "any" }],
        outputs: [{ id: "registry-image", label: "Registry Image", type: "any" }],
      } as Node;

    case "deploy":
      return {
        ...base,
        id: `deploy-${Date.now()}`,
        type: "deploy",
        title: "Deploy",
        icon: "🚀",
        inputs: [
          { id: "image", label: "Image", type: "any" },
          { id: "config", label: "Config", type: "any" },
        ],
        outputs: [{ id: "deployment", label: "Deployment", type: "any" }],
      } as Node;

    case "logs":
      return {
        ...base,
        id: `logs-${Date.now()}`,
        type: "logs",
        title: "Logs",
        icon: "📜",
        inputs: [{ id: "source", label: "Source", type: "any" }],
        outputs: [],
      } as Node;

    case "environment":
      return {
        ...base,
        id: `env-${Date.now()}`,
        type: "environment",
        title: "Environment",
        icon: "🌱",
        inputs: [],
        outputs: [{ id: "env-vars", label: "Env Vars", type: "any" }],
      } as Node;

    case "secrets":
      return {
        ...base,
        id: `secrets-${Date.now()}`,
        type: "secrets",
        title: "Secrets",
        icon: "🔐",
        inputs: [],
        outputs: [{ id: "secrets", label: "Secrets", type: "any" }],
      } as Node;

    case "trigger":
      return {
        ...base,
        id: `trigger-${Date.now()}`,
        type: "trigger",
        title: "Trigger",
        icon: "⚡",
        inputs: [],
        outputs: [{ id: "event", label: "Event", type: "any" }],
      } as Node;

    case "action":
      return {
        ...base,
        id: `action-${Date.now()}`,
        type: "action",
        title: "Action",
        icon: "⚙️",
        inputs: [{ id: "input", label: "Input", type: "any" }],
        outputs: [{ id: "output", label: "Output", type: "any" }],
      } as Node;

    case "condition":
      return {
        ...base,
        id: `condition-${Date.now()}`,
        type: "condition",
        title: "Condition",
        icon: "❓",
        inputs: [{ id: "value", label: "Value", type: "any" }],
        outputs: [
          { id: "true", label: "True", type: "any" },
          { id: "false", label: "False", type: "any" },
        ],
      } as Node;

    default:
      throw new Error(`Unknown node type: ${type}`);
  }
};

export function useGraph(initialNodes: Node[] = [], initialConnections: Connection[] = []) {
  const [nodes, setNodes] = useState<Node[]>(initialNodes);
  const [connections, setConnections] = useState<Connection[]>(initialConnections);

  const addNode = useCallback((type: Node["type"], x: number, y: number) => {
    const newNode = createDefaultNode(type, x, y);
    setNodes((prev) => [...prev, newNode]);
    return newNode;
  }, []);

  const removeNode = useCallback((nodeId: string) => {
    setNodes((prev) => prev.filter((n) => n.id !== nodeId));
    setConnections((prev) =>
      prev.filter(
        (conn) => conn.sourceNodeId !== nodeId && conn.targetNodeId !== nodeId
      )
    );
  }, []);

  const updateNode = useCallback((nodeId: string, updates: Partial<Node>) => {
    setNodes((prev) =>
      prev.map((node) => (node.id === nodeId ? { ...node, ...updates } : node))
    );
  }, []);

  const addConnection = useCallback(
    (sourceNodeId: string, sourcePortId: string, targetNodeId: string, targetPortId: string) => {
      const newConnection: Connection = {
        id: `conn-${Date.now()}`,
        sourceNodeId,
        sourcePortId,
        targetNodeId,
        targetPortId,
      };

      // Check for cycles (basic DAG validation)
      // TODO: Implement proper cycle detection
      setConnections((prev) => [...prev, newConnection]);
      return newConnection;
    },
    []
  );

  const removeConnection = useCallback((connectionId: string) => {
    setConnections((prev) => prev.filter((conn) => conn.id !== connectionId));
  }, []);

  const duplicateNode = useCallback((nodeId: string) => {
    const node = nodes.find((n) => n.id === nodeId);
    if (!node) return;

    const newNode = createDefaultNode(node.type, node.x + 50, node.y + 50);
    newNode.data = { ...node.data };
    setNodes((prev) => [...prev, newNode]);
    return newNode;
  }, [nodes]);

  // Validate graph (check for cycles, etc.)
  const validateGraph = useCallback((): { valid: boolean; errors: string[] } => {
    const errors: string[] = [];

    // Check for cycles using DFS
    const visited = new Set<string>();
    const recStack = new Set<string>();

    const hasCycle = (nodeId: string): boolean => {
      if (recStack.has(nodeId)) return true;
      if (visited.has(nodeId)) return false;

      visited.add(nodeId);
      recStack.add(nodeId);

      const outgoing = connections.filter((c) => c.sourceNodeId === nodeId);
      for (const conn of outgoing) {
        if (hasCycle(conn.targetNodeId)) return true;
      }

      recStack.delete(nodeId);
      return false;
    };

    for (const node of nodes) {
      if (!visited.has(node.id) && hasCycle(node.id)) {
        errors.push(`Cycle detected involving node ${node.id}`);
      }
    }

    return { valid: errors.length === 0, errors };
  }, [nodes, connections]);

  // Get execution order (topological sort)
  const getExecutionOrder = useCallback((): Node[] => {
    const inDegree = new Map<string, number>();
    const graph = new Map<string, string[]>();

    // Initialize
    nodes.forEach((node) => {
      inDegree.set(node.id, 0);
      graph.set(node.id, []);
    });

    // Build graph and calculate in-degrees
    connections.forEach((conn) => {
      const current = inDegree.get(conn.targetNodeId) || 0;
      inDegree.set(conn.targetNodeId, current + 1);

      const neighbors = graph.get(conn.sourceNodeId) || [];
      neighbors.push(conn.targetNodeId);
      graph.set(conn.sourceNodeId, neighbors);
    });

    // Topological sort
    const queue: string[] = [];
    inDegree.forEach((degree, nodeId) => {
      if (degree === 0) queue.push(nodeId);
    });

    const result: Node[] = [];
    while (queue.length > 0) {
      const nodeId = queue.shift()!;
      const node = nodes.find((n) => n.id === nodeId);
      if (node) result.push(node);

      const neighbors = graph.get(nodeId) || [];
      neighbors.forEach((neighborId) => {
        const degree = inDegree.get(neighborId)! - 1;
        inDegree.set(neighborId, degree);
        if (degree === 0) queue.push(neighborId);
      });
    }

    return result;
  }, [nodes, connections]);

  return {
    nodes,
    connections,
    setNodes,
    setConnections,
    addNode,
    removeNode,
    updateNode,
    addConnection,
    removeConnection,
    duplicateNode,
    validateGraph,
    getExecutionOrder,
  };
}

