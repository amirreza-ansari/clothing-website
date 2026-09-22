export const MENTOR_SUCCESS = "lapiran:mentor-success";
export const MENTOR_READY = "lapiran:mentor-ready";
export const MENTOR_PREPARE = "lapiran:mentor-prepare";
/** Called only after an application operation confirms success, before navigation/remount. */
export function mentorSuccess(id: string, element: HTMLElement | null) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(MENTOR_SUCCESS, { detail: { id, element } }));
  }
}

export const MENTOR_AUTH_REQUIRED = "lapiran:mentor-auth-required";
export function mentorAuthRequired() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(MENTOR_AUTH_REQUIRED));
}
