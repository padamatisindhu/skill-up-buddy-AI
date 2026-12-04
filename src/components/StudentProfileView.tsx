import React, { useEffect, useState } from 'react';
import { Check, Plus, Sparkles, X } from 'lucide-react';
import type { StudentProfile } from '../types';

interface StudentProfileViewProps {
  profile: StudentProfile | null;
  loadingDiscovery: boolean;
  onSaveOnly: (profile: StudentProfile) => void;
  onSaveAndDiscover: (profile: StudentProfile) => Promise<void>;
}

const EDUCATION_OPTIONS = [
  'B.Tech / B.E.',
  'B.Sc',
  'BCA',
  'B.Com / BBA',
  'M.Tech / M.Sc',
  'MCA',
  'Diploma',
  'Other',
];

const YEAR_OPTIONS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year / Final Year',
  'Postgraduate / Recent Grad',
];

const SUGGESTED_BRANCHES = [
  'Computer Science',
  'Information Technology',
  'Electronics & Communication',
  'Data Science & AI',
  'Mechanical Engineering',
  'Commerce & Business',
];

const SUGGESTED_INTERESTS = [
  'Web Development',
  'AI & Machine Learning',
  'Data Analytics',
  'Mobile Apps',
  'Cloud & DevOps',
  'Cybersecurity',
  'UI/UX Design',
  'Product Management',
  'Embedded Systems',
  'Game Development',
];

const SUGGESTED_SKILLS = [
  'Python',
  'JavaScript',
  'Java',
  'C++',
  'HTML/CSS',
  'SQL',
  'Git & GitHub',
  'React',
  'Excel',
  'Figma',
];

const SAMPLE_PROFILE: StudentProfile = {
  name: 'Aarav Sharma',
  education: 'B.Tech / B.E.',
  branch: 'Computer Science',
  year: '2nd Year',
  interests: ['Web Development', 'AI & Machine Learning', 'Product Management'],
  skills: ['Python', 'HTML/CSS', 'Git & GitHub'],
  careerGoals:
    'I want to figure out whether software engineering or AI/data roles fit me best, build strong portfolio projects, and secure a summer internship.',
  weeklyHours: 12,
};

interface FormErrors {
  name?: string;
  education?: string;
  branch?: string;
  year?: string;
  interests?: string;
  careerGoals?: string;
}

export function StudentProfileView({
  profile,
  loadingDiscovery,
  onSaveOnly,
  onSaveAndDiscover,
}: StudentProfileViewProps) {
  const [name, setName] = useState(profile?.name ?? '');
  const [education, setEducation] = useState(profile?.education ?? 'B.Tech / B.E.');
  const [customEducation, setCustomEducation] = useState('');
  const [branch, setBranch] = useState(profile?.branch ?? '');
  const [year, setYear] = useState(profile?.year ?? '2nd Year');
  const [interests, setInterests] = useState<string[]>(profile?.interests ?? []);
  const [interestInput, setInterestInput] = useState('');
  const [skills, setSkills] = useState<string[]>(profile?.skills ?? []);
  const [skillInput, setSkillInput] = useState('');
  const [careerGoals, setCareerGoals] = useState(profile?.careerGoals ?? '');
  const [weeklyHours, setWeeklyHours] = useState<number>(profile?.weeklyHours ?? 10);
  const [errors, setErrors] = useState<FormErrors>({});
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      if (EDUCATION_OPTIONS.includes(profile.education)) {
        setEducation(profile.education);
        setCustomEducation('');
      } else {
        setEducation('Other');
        setCustomEducation(profile.education);
      }
      setBranch(profile.branch);
      setYear(profile.year);
      setInterests(profile.interests);
      setSkills(profile.skills);
      setCareerGoals(profile.careerGoals);
      setWeeklyHours(profile.weeklyHours || 10);
    }
  }, [profile]);

  const resolvedEducation = education === 'Other' ? customEducation.trim() : education;

  function validate(): StudentProfile | null {
    const nextErrors: FormErrors = {};
    if (name.trim().length < 2) {
      nextErrors.name = 'Enter your full name (at least 2 characters).';
    }
    if (!resolvedEducation) {
      nextErrors.education = 'Select or type your current degree program.';
    }
    if (!branch.trim()) {
      nextErrors.branch = 'Enter your branch or major (e.g., Computer Science).';
    }
    if (!year) {
      nextErrors.year = 'Select your current year of study.';
    }
    if (interests.length === 0) {
      nextErrors.interests = 'Add at least one area of interest so AI can match careers.';
    }
    if (careerGoals.trim().length < 10) {
      nextErrors.careerGoals = 'Write a brief sentence about your career goals or what feels confusing right now.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return null;

    return {
      name: name.trim(),
      education: resolvedEducation,
      branch: branch.trim(),
      year,
      interests,
      skills,
      careerGoals: careerGoals.trim(),
      weeklyHours,
    };
  }

  function addInterest(item: string) {
    const clean = item.trim();
    if (!clean) return;
    if (!interests.some((i) => i.toLowerCase() === clean.toLowerCase())) {
      setInterests((prev) => [...prev, clean]);
      setErrors((prev) => ({ ...prev, interests: undefined }));
    }
    setInterestInput('');
  }

  function removeInterest(item: string) {
    setInterests((prev) => prev.filter((i) => i !== item));
  }

  function addSkill(item: string) {
    const clean = item.trim();
    if (!clean) return;
    if (!skills.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setSkills((prev) => [...prev, clean]);
    }
    setSkillInput('');
  }

  function removeSkill(item: string) {
    setSkills((prev) => prev.filter((s) => s !== item));
  }

  function applySample() {
    setName(SAMPLE_PROFILE.name);
    setEducation(SAMPLE_PROFILE.education);
    setCustomEducation('');
    setBranch(SAMPLE_PROFILE.branch);
    setYear(SAMPLE_PROFILE.year);
    setInterests(SAMPLE_PROFILE.interests);
    setSkills(SAMPLE_PROFILE.skills);
    setCareerGoals(SAMPLE_PROFILE.careerGoals);
    setWeeklyHours(SAMPLE_PROFILE.weeklyHours);
    setErrors({});
    setSavedNotice(false);
  }

  function handleSaveOnly(e: React.FormEvent) {
    e.preventDefault();
    const valid = validate();
    if (!valid) return;
    onSaveOnly(valid);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  }

  async function handleSaveAndDiscover(e: React.FormEvent) {
    e.preventDefault();
    const valid = validate();
    if (!valid) return;
    await onSaveAndDiscover(valid);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Student Profile</h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Tell Skill-Up Buddy about your background, interests, and current skills so every career recommendation, roadmap, and project fits your college schedule.
          </p>
        </div>
        <button
          type="button"
          onClick={applySample}
          className="self-start sm:self-auto px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Load Sample Student
        </button>
      </div>

      <form onSubmit={handleSaveAndDiscover} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <h2 className="text-base font-semibold text-slate-900">Academic Background</h2>

          <div>
            <label htmlFor="student-name" className="block text-sm font-medium text-slate-700 mb-1.5">
              Full Name <span className="text-red-600">*</span>
            </label>
            <input
              id="student-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              placeholder="e.g., Priya Patel"
              className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 ${
                errors.name ? 'border-red-500' : 'border-slate-200'
              }`}
            />
            {errors.name && <p className="mt-1.5 text-xs text-red-600">{errors.name}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="student-edu" className="block text-sm font-medium text-slate-700 mb-1.5">
                Degree / Education <span className="text-red-600">*</span>
              </label>
              <select
                id="student-edu"
                value={education}
                onChange={(e) => {
                  setEducation(e.target.value);
                  if (errors.education) setErrors((prev) => ({ ...prev, education: undefined }));
                }}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                {EDUCATION_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {education === 'Other' && (
                <input
                  type="text"
                  value={customEducation}
                  onChange={(e) => setCustomEducation(e.target.value)}
                  placeholder="Enter your degree name"
                  className="mt-2 w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              )}
              {errors.education && <p className="mt-1.5 text-xs text-red-600">{errors.education}</p>}
            </div>

            <div>
              <label htmlFor="student-year" className="block text-sm font-medium text-slate-700 mb-1.5">
                Year of Study <span className="text-red-600">*</span>
              </label>
              <select
                id="student-year"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                {YEAR_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {errors.year && <p className="mt-1.5 text-xs text-red-600">{errors.year}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="student-branch" className="block text-sm font-medium text-slate-700 mb-1.5">
              Branch / Major <span className="text-red-600">*</span>
            </label>
            <input
              id="student-branch"
              type="text"
              value={branch}
              onChange={(e) => {
                setBranch(e.target.value);
                if (errors.branch) setErrors((prev) => ({ ...prev, branch: undefined }));
              }}
              placeholder="e.g., Computer Science & Engineering"
              className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 ${
                errors.branch ? 'border-red-500' : 'border-slate-200'
              }`}
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {SUGGESTED_BRANCHES.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => {
                    setBranch(b);
                    setErrors((prev) => ({ ...prev, branch: undefined }));
                  }}
                  className={`px-2.5 py-1 text-xs rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                    branch === b
                      ? 'bg-blue-50 border-blue-200 text-blue-700 font-medium'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
            {errors.branch && <p className="mt-1.5 text-xs text-red-600">{errors.branch}</p>}
          </div>

          <div>
            <label htmlFor="career-goals" className="block text-sm font-medium text-slate-700 mb-1.5">
              Career Goals & Current Confusion <span className="text-red-600">*</span>
            </label>
            <textarea
              id="career-goals"
              rows={4}
              value={careerGoals}
              onChange={(e) => {
                setCareerGoals(e.target.value);
                if (errors.careerGoals) setErrors((prev) => ({ ...prev, careerGoals: undefined }));
              }}
              placeholder="Share what you want to achieve (e.g., 'I enjoy solving logic puzzles and want an internship next year, but I'm confused between backend development and data science.')"
              className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 ${
                errors.careerGoals ? 'border-red-500' : 'border-slate-200'
              }`}
            />
            {errors.careerGoals && (
              <p className="mt-1.5 text-xs text-red-600">{errors.careerGoals}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="weekly-hours" className="text-sm font-medium text-slate-700">
                Weekly Study Time Available
              </label>
              <span className="font-mono text-sm font-semibold text-blue-700 tabular-nums">
                {weeklyHours} hrs / week
              </span>
            </div>
            <input
              id="weekly-hours"
              type="range"
              min={3}
              max={35}
              step={1}
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer"
            />
            <div className="flex justify-between text-xs text-slate-500 mt-1 tabular-nums">
              <span>3 hrs (light)</span>
              <span>12 hrs (balanced)</span>
              <span>35 hrs (intensive)</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Interests <span className="text-red-600">*</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pick areas that excite you or add your own topics.
              </p>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={interestInput}
                onChange={(e) => setInterestInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addInterest(interestInput);
                  }
                }}
                placeholder="Type an interest and press Enter"
                className="flex-1 min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
              <button
                type="button"
                onClick={() => addInterest(interestInput)}
                className="px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>

            {interests.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {interests.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => removeInterest(item)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-blue-50 text-blue-800 border border-blue-200 rounded-md hover:bg-blue-100 transition-colors cursor-pointer"
                    title="Remove interest"
                  >
                    <span>{item}</span>
                    <X className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>
            )}

            <div className="pt-2 border-t border-slate-100">
              <p className="text-xs text-slate-500 mb-2">Quick add:</p>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_INTERESTS.filter((s) => !interests.includes(s)).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => addInterest(item)}
                    className="px-2.5 py-1 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    + {item}
                  </button>
                ))}
              </div>
            </div>
            {errors.interests && <p className="text-xs text-red-600">{errors.interests}</p>}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Current Skills</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Include languages or tools you already know (leave empty if starting fresh).
              </p>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkill(skillInput);
                  }
                }}
                placeholder="e.g., Python, SQL, Figma"
                className="flex-1 min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
              <button
                type="button"
                onClick={() => addSkill(skillInput)}
                className="px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>

            {skills.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {skills.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => removeSkill(item)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-md hover:bg-emerald-100 transition-colors cursor-pointer"
                    title="Remove skill"
                  >
                    <span>{item}</span>
                    <X className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>
            )}

            <div className="pt-2 border-t border-slate-100">
              <p className="text-xs text-slate-500 mb-2">Common starter skills:</p>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_SKILLS.filter((s) => !skills.includes(s)).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => addSkill(item)}
                    className="px-2.5 py-1 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    + {item}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              type="submit"
              disabled={loadingDiscovery}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              {loadingDiscovery ? 'Analyzing Profile...' : 'Save & Discover Careers'}
            </button>
            <button
              type="button"
              onClick={handleSaveOnly}
              disabled={loadingDiscovery}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-3 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              {savedNotice ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  Saved
                </>
              ) : (
                'Save Only'
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
