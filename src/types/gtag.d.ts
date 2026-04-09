

export {};

declare global {
  interface Window {
    gtag: (
      command: "config" | "event" | "set" | "get" | "consent",
      targetId: string | Record<string, any>,
      config?: Record<string, any>
    ) => void;
    dataLayer: any[];
  }
}
