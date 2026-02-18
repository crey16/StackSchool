import { API_BASE_URL } from "./config";
import { useAuthStore } from "../stores/authStore";
import type {
  DailyActivity,
  DailyCompleteResponse,
  DailyContent,
  FriendProfile,
  FriendRequestsList,
  Lesson,
  LessonCompleteResponse,
  Module,
  NextRecommendation,
  ProgressEntry,
  Scenario,
  ScenarioRecommendation,
  ScenarioSubmitResponse,
  SkillStats,
  TokenResponse,
  User,
  UserSearchResult,
} from "../types";

export class SessionExpiredError extends Error {
  constructor() {
    super("Session expired. Please log in again.");
    this.name = "SessionExpiredError";
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  _isRetry = false
): Promise<T> {
  const start = Date.now();
  const { token } = useAuthStore.getState();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  if (__DEV__) {
    const durationMs = Date.now() - start;
    console.log(`[API] ${options.method ?? "GET"} ${path} ${durationMs}ms`);
  }

  if (res.status === 401 && !_isRetry) {
    const { refreshToken, setTokens, clearTokens } = useAuthStore.getState();

    if (refreshToken) {
      try {
        const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh_token: refreshToken }),
        });

        if (refreshRes.ok) {
          const data: TokenResponse = await refreshRes.json();
          await setTokens(data.access_token, data.refresh_token);
          return request<T>(path, options, true);
        }
      } catch {
        // Network error during refresh — fall through to clearTokens
      }
    }

    await clearTokens();
    throw new SessionExpiredError();
  }

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${res.status}: ${body}`);
  }

  return res.json() as Promise<T>;
}

export async function register(
  email: string,
  password: string
): Promise<TokenResponse> {
  return request<TokenResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function login(
  email: string,
  password: string
): Promise<TokenResponse> {
  return request<TokenResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function logout(refreshToken: string): Promise<void> {
  try {
    await fetch(`${API_BASE_URL}/auth/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
  } catch {
    // Best-effort — local token is cleared regardless
  }
}

export async function getMe(): Promise<User> {
  return request<User>("/auth/me");
}

export async function getModules(): Promise<Module[]> {
  return request<Module[]>("/content/modules");
}

export async function getLessons(moduleId: number): Promise<Lesson[]> {
  return request<Lesson[]>(`/content/lessons?module_id=${moduleId}`);
}

export async function recordAttempt(
  lessonId: number,
  isCorrect: boolean,
  selectedChoiceId: string
): Promise<void> {
  await request("/progress/attempts", {
    method: "POST",
    body: JSON.stringify({
      lesson_id: lessonId,
      is_correct: isCorrect,
      selected_choice_id: selectedChoiceId,
    }),
  });
}

export async function completeLessonOnServer(
  lessonId: number
): Promise<LessonCompleteResponse> {
  return request<LessonCompleteResponse>("/progress/lesson-complete", {
    method: "POST",
    body: JSON.stringify({ lesson_id: lessonId }),
  });
}

export async function getCompletedLessons(): Promise<ProgressEntry[]> {
  return request<ProgressEntry[]>("/progress/lessons");
}

// Scenario API

export async function getRandomScenario(options?: {
  moduleId?: number;
  difficulty?: number;
  skillTag?: string;
}): Promise<Scenario> {
  const params = new URLSearchParams();
  if (options?.moduleId !== undefined) {
    params.append("module_id", String(options.moduleId));
  }
  if (options?.difficulty !== undefined) {
    params.append("difficulty", String(options.difficulty));
  }
  if (options?.skillTag) {
    params.append("skill_tag", options.skillTag);
  }
  const qs = params.toString();
  return request<Scenario>(`/scenarios/random${qs ? `?${qs}` : ""}`);
}

export async function submitScenario(
  scenarioId: number,
  selectedChoiceId: string
): Promise<ScenarioSubmitResponse> {
  return request<ScenarioSubmitResponse>("/scenarios/submit", {
    method: "POST",
    body: JSON.stringify({
      scenario_id: scenarioId,
      selected_choice_id: selectedChoiceId,
    }),
  });
}

export async function getSkillStats(): Promise<SkillStats[]> {
  return request<SkillStats[]>("/scenarios/skill-stats");
}

export async function getScenarioRecommendation(): Promise<ScenarioRecommendation> {
  return request<ScenarioRecommendation>("/scenarios/recommendation");
}

// Phase 7: Next recommendation

export async function getNextRecommendation(): Promise<NextRecommendation> {
  return request<NextRecommendation>("/recommendations/next");
}

// Phase 9: Activity calendar

export async function getActivityData(
  start: string,
  end: string
): Promise<DailyActivity[]> {
  return request<DailyActivity[]>(`/stats/activity?start=${start}&end=${end}`);
}

// Phase 9: Password reset

export async function forgotPassword(email: string): Promise<void> {
  await fetch(`${API_BASE_URL}/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
}

export async function resetPassword(
  token: string,
  newPassword: string
): Promise<{ message: string }> {
  const res = await fetch(`${API_BASE_URL}/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, new_password: newPassword }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${res.status}: ${body}`);
  }
  return res.json();
}

// Phase 10: Daily lesson

export async function getDaily(): Promise<DailyContent> {
  return request<DailyContent>("/daily");
}

export async function completeDaily(): Promise<DailyCompleteResponse> {
  return request<DailyCompleteResponse>("/daily/complete", { method: "POST" });
}

// Phase 10: Friends

export async function searchUsers(q: string): Promise<UserSearchResult[]> {
  return request<UserSearchResult[]>(
    `/users/search?q=${encodeURIComponent(q)}`
  );
}

export async function sendFriendRequest(toUserId: number): Promise<{ status: string; request_id?: number; message?: string }> {
  return request("/friends/request", {
    method: "POST",
    body: JSON.stringify({ to_user_id: toUserId }),
  });
}

export async function getFriendRequests(): Promise<FriendRequestsList> {
  return request<FriendRequestsList>("/friends/requests");
}

export async function respondToFriendRequest(
  requestId: number,
  action: "accept" | "reject"
): Promise<{ status: string }> {
  return request("/friends/respond", {
    method: "POST",
    body: JSON.stringify({ request_id: requestId, action }),
  });
}

export async function getFriends(): Promise<FriendProfile[]> {
  return request<FriendProfile[]>("/friends");
}
