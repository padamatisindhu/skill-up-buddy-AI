export interface StudentProfile {
  name: string;
  education: string;
  branch: string;
  year: string;
  interests: string[];
  skills: string[];
  careerGoals: string;
  weeklyHours: number;
}

export interface CareerOption {
  id: string;
  title: string;
  tagline: string;
  whySuitable: string;
  dayToDay: string;
  entryRoles: string[];
  keySkillsNeeded: string[];
  growthOutlook: string;
}

export interface CareerDiscoveryResult {
  summary: string;
  recommendations: CareerOption[];
  generatedAt: string;
}

export interface RoadmapMilestone {
  id: string;
  title: string;
  estimatedHours: number;
}

export interface RoadmapMonth {
  month: number;
  title: string;
  focusArea: string;
  objective: string;
  deliverable: string;
  milestones: RoadmapMilestone[];
}

export type SkillCategory =
  | 'Programming Language'
  | 'Technical Skill'
  | 'Tool & Framework'
  | 'Core Concept';

export type SkillPriority = 'Essential' | 'Recommended' | 'Bonus';

export interface SkillRecommendation {
  id: string;
  name: string;
  category: SkillCategory;
  priority: SkillPriority;
  reason: string;
  learningPathTip: string;
}

export interface LearningResource {
  id: string;
  title: string;
  provider: string;
  format: 'Documentation' | 'Interactive Course' | 'Video Series' | 'Practice Platform' | 'Guide';
  cost: 'Free' | 'Freemium';
  url: string;
  forSkill: string;
  description: string;
}

export type ProjectLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface ProjectSuggestion {
  id: string;
  title: string;
  level: ProjectLevel;
  summary: string;
  whyItHelps: string;
  techStack: string[];
  estimatedDuration: string;
  steps: string[];
}

export type Weekday =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export interface WeeklyPlanDay {
  day: Weekday;
  theme: string;
  focusTask: string;
  durationMinutes: number;
  resourceTip: string;
}

export interface CareerPlanBundle {
  targetCareer: string;
  roadmap: RoadmapMonth[];
  skills: SkillRecommendation[];
  resources: LearningResource[];
  projects: ProjectSuggestion[];
  weeklyPlan: WeeklyPlanDay[];
  generatedAt: string;
}

export type TaskSource = 'Roadmap' | 'Project' | 'Weekly Plan' | 'Skill' | 'Custom';

export interface TrackerTask {
  id: string;
  title: string;
  source: TaskSource;
  category: string;
  completed: boolean;
  completedAt?: string;
  estimatedMinutes: number;
  dayTag?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export type SkillStatus = 'not_started' | 'learning' | 'mastered';

export type NavSection =
  | 'overview'
  | 'profile'
  | 'discovery'
  | 'roadmap'
  | 'skills'
  | 'projects'
  | 'weekly-plan'
  | 'progress'
  | 'assistant';
