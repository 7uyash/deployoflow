import { useState, useEffect, useCallback } from "react";

export type ActivityType = "build" | "push" | "deploy" | "container" | "system";

export type ActivityStatus = "success" | "error" | "in_progress" | "warning";

export interface ActivityEvent {
  id: string;
  type: ActivityType;
  status: ActivityStatus;
  title: string;
  message: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

const MAX_EVENTS = 100; // Keep last 100 events

export function useActivity() {
  const [events, setEvents] = useState<ActivityEvent[]>([]);

  // Load events from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem("deployoflow_activity");
      if (stored) {
        const parsed = JSON.parse(stored);
        const eventsWithDates = parsed.map((e: any) => ({
          ...e,
          timestamp: new Date(e.timestamp),
        }));
        setEvents(eventsWithDates);
      }
    } catch (err) {
      console.error("Failed to load activity events:", err);
    }
  }, []);

  // Save events to localStorage whenever they change
  useEffect(() => {
    try {
      const toStore = events.slice(-MAX_EVENTS); // Only keep last MAX_EVENTS
      localStorage.setItem("deployoflow_activity", JSON.stringify(toStore));
    } catch (err) {
      console.error("Failed to save activity events:", err);
    }
  }, [events]);

  const addEvent = useCallback(
    (
      type: ActivityType,
      status: ActivityStatus,
      title: string,
      message: string,
      metadata?: Record<string, any>
    ) => {
      const event: ActivityEvent = {
        id: Math.random().toString(36).substring(2, 9) + Date.now().toString(36),
        type,
        status,
        title,
        message,
        timestamp: new Date(),
        metadata,
      };

      setEvents((prev) => {
        const updated = [event, ...prev];
        return updated.slice(0, MAX_EVENTS); // Keep only last MAX_EVENTS
      });

      return event.id;
    },
    []
  );

  const clearEvents = useCallback(() => {
    setEvents([]);
    localStorage.removeItem("deployoflow_activity");
  }, []);

  const getEventsByType = useCallback(
    (type: ActivityType) => {
      return events.filter((e) => e.type === type);
    },
    [events]
  );

  const getRecentEvents = useCallback(
    (count: number = 10) => {
      return events.slice(0, count);
    },
    [events]
  );

  return {
    events,
    addEvent,
    clearEvents,
    getEventsByType,
    getRecentEvents,
  };
}

