export interface Module {
  id: number;
  title: string;
  description: string;
  order_index: number;
  is_active: boolean;
  created_at: string;
}

export interface Choice {
  id: string;
  label: string;
}

export interface Screen {
  type: "info" | "question" | "drill" | "recap";
  content: string;
  choices?: Choice[];
  correct_choice_id?: string;
}

export interface LessonContentJson {
  screens: Screen[];
  skill_tags: string[];
  xp_reward: number;
}

export interface Lesson {
  id: number;
  module_id: number;
  lesson_type: string;
  title: string;
  order_index: number;
  content_json: LessonContentJson;
  estimated_time_seconds: number | null;
  difficulty: number | null;
  version: number;
  is_active: boolean;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface User {
  id: number;
  email: string;
  xp: number;
  level: number;
  streak_count: number;
  last_active_date: string | null;
  created_at: string;
}

export interface LessonCompleteResponse {
  xp_earned: number;
  total_xp: number;
  level: number;
  streak_count: number;
}

export interface ProgressEntry {
  lesson_id: number;
  status: string;
  completed_at: string | null;
}

// Scenario types

export interface ScenarioChoice {
  id: string;
  label: string;
}

export interface ScenarioJson {
  prompt: string;
  game_state: Record<string, any>;
  hero_cards: string[];
  board: string[];
  street?: string;
  villain_archetype?: string | null;
  choices: ScenarioChoice[];
  evaluation: {
    correct_choice_id: string;
    acceptable_choice_ids: string[];
  };
  explanation: string;
  rule_of_thumb: string;
}

export interface Scenario {
  id: number;
  module_id: number;
  skill_tag: string;
  difficulty: number;
  scenario_json: ScenarioJson;
  version: number;
  is_active: boolean;
  created_at: string;
}

export interface ScenarioSubmitResponse {
  is_correct: boolean;
  xp_awarded: number;
  correct_choice_id: string;
  explanation: string;
  rule_of_thumb: string;
}

export interface SkillStats {
  skill_tag: string;
  total_attempts: number;
  correct_attempts: number;
}

export interface ScenarioRecommendation {
  recommended_skill_tag: string | null;
  recommended_difficulty: number;
  reason: string;
}

// Phase 7: Next recommendation

export interface NextRecommendation {
  type: "lesson" | "scenario";
  lesson_id: number | null;
  lesson: Lesson | null;
  scenario_filters: {
    module_id: number | null;
    difficulty: number | null;
    skill_tag: string | null;
  } | null;
  reason: string;
  skill_tag: string | null;
  difficulty: number | null;
}

// Phase 9: Daily activity

export interface DailyActivity {
  date: string; // "YYYY-MM-DD"
  xp_earned: number;
  lessons_completed: number;
  scenarios_completed: number;
}

// Phase 10: Daily lesson

export interface DailyContent {
  date: string; // "YYYY-MM-DD"
  content_type: "lesson" | "scenario";
  lesson: Lesson | null;
  scenario: Scenario | null;
  title: string;
  estimated_time_seconds: number;
  is_completed: boolean;
}

export interface DailyCompleteResponse {
  xp_awarded: number;
  already_completed: boolean;
  total_xp: number;
}

// Phase 10: Friends

export interface UserSearchResult {
  id: number;
  email: string;
  xp: number;
  level: number;
  streak_count: number;
}

export interface FriendRequestOut {
  id: number;
  from_user_id: number;
  to_user_id: number;
  status: string;
  created_at: string;
  from_user: UserSearchResult | null;
  to_user: UserSearchResult | null;
}

export interface FriendRequestsList {
  incoming: FriendRequestOut[];
  outgoing: FriendRequestOut[];
}

export interface FriendProfile {
  id: number;
  email: string;
  xp: number;
  level: number;
  streak_count: number;
}
