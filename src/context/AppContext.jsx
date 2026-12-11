import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ADMIN_ACCOUNTS,
  ALL_TEAM_CATALOG,
  INITIAL_BUILDS,
  INITIAL_JOBS,
  INITIAL_MEETUPS,
  INITIAL_NOTIFICATIONS,
  INITIAL_SKILLS,
  INITIAL_STUDENTS,
  INITIAL_SUBMISSIONS,
  INITIAL_TALKS,
  INITIAL_TASKS,
  INITIAL_WIKIS,
  INITIAL_WIKI_PROPOSALS,
} from '../data/seedData';

const STORAGE_KEY = 'g2r2_folks_pwa_state_v4';

const ARRAY_KEYS = [
  'teams',
  'students',
  'skills',
  'tasks',
  'submissions',
  'builds',
  'jobs',
  'meetups',
  'talks',
  'wikiProposals',
  'notifications',
  'registrationLogs',
];

function makeId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function getInitials(name) {
  const parts = String(name || 'U')
    .trim()
    .split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'GF';
}

function buildDefaultState() {
  return {
    teams: ALL_TEAM_CATALOG.map((t) => ({ ...t, archived: false })),
    students: INITIAL_STUDENTS,
    skills: INITIAL_SKILLS,
    tasks: INITIAL_TASKS,
    submissions: INITIAL_SUBMISSIONS,
    builds: INITIAL_BUILDS,
    jobs: INITIAL_JOBS,
    meetups: INITIAL_MEETUPS,
    talks: INITIAL_TALKS,
    wikis: INITIAL_WIKIS,
    wikiProposals: INITIAL_WIKI_PROPOSALS,
    notifications: INITIAL_NOTIFICATIONS,
    registrationLogs: [],
  };
}

function normalizeState(rawState) {
  const base = buildDefaultState();
  if (!rawState || typeof rawState !== 'object') return base;
  const next = { ...base };
  for (const key of ARRAY_KEYS) {
    next[key] = Array.isArray(rawState[key]) ? rawState[key] : base[key];
  }
  next.wikis =
    rawState.wikis && typeof rawState.wikis === 'object' && !Array.isArray(rawState.wikis)
      ? rawState.wikis
      : base.wikis;
  return next;
}

function loadState() {
  try {
    if (
      localStorage.getItem('g2r2_folks_pwa_state_v1') ||
      localStorage.getItem('g2r2_folks_pwa_state_v2') ||
      localStorage.getItem('g2r2_folks_pwa_state_v3')
    ) {
      localStorage.removeItem('g2r2_folks_pwa_state_v1');
      localStorage.removeItem('g2r2_folks_pwa_state_v2');
      localStorage.removeItem('g2r2_folks_pwa_state_v3');
      localStorage.removeItem('g2r2_auth_role');
      localStorage.removeItem('g2r2_student_id');
      localStorage.removeItem('g2r2_active_group');
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildDefaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.teams)) return buildDefaultState();
    return normalizeState(parsed);
  } catch {
    return buildDefaultState();
  }
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [data, setData] = useState(loadState);
  const [authRole, setAuthRole] = useState(() => {
    try {
      return localStorage.getItem('g2r2_auth_role') || null;
    } catch {
      return null;
    }
  });
  const [currentStudentId, setCurrentStudentId] = useState(() => {
    try {
      const val = localStorage.getItem('g2r2_student_id');
      return val && val !== 'null' ? val : null;
    } catch {
      return null;
    }
  });
  const [activeGroupId, setActiveGroupId] = useState(() => {
    try {
      const urlParam = new URLSearchParams(window.location.search).get('group');
      return urlParam || localStorage.getItem('g2r2_active_group') || null;
    } catch {
      return null;
    }
  });
  const [studentPage, setStudentPage] = useState('overview');
  const [studentHubTab, setStudentHubTab] = useState('meetups');
  const [redirectNotice, setRedirectNotice] = useState(false);

  const [leadGroupId, setLeadGroupId] = useState(() => {
    try {
      const val = localStorage.getItem('g2r2_lead_group');
      return val && val !== 'null' ? val : null;
    } catch {
      return null;
    }
  });
  const [leadPage, setLeadPage] = useState('dashboard');
  const [leadMeetupsTab, setLeadMeetupsTab] = useState('meetups');

  const [adminPage, setAdminPage] = useState('teams');
  const [adminHubTab, setAdminHubTab] = useState('calendar');

  const [toast, setToast] = useState(null);
  const latestDataRef = useRef(data);

  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  useEffect(() => {
    latestDataRef.current = data;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota errors
    }
  }, [data]);

  const applyLocalChange = useCallback((updater) => {
    const prev = latestDataRef.current;
    const next = normalizeState(typeof updater === 'function' ? updater(prev) : updater);
    latestDataRef.current = next;
    setData(next);
    return Promise.resolve({ ok: true });
  }, []);

  useEffect(() => {
    try {
      if (authRole) localStorage.setItem('g2r2_auth_role', authRole);
      else localStorage.removeItem('g2r2_auth_role');
    } catch {
      // ignore
    }
  }, [authRole]);

  useEffect(() => {
    try {
      if (currentStudentId) localStorage.setItem('g2r2_student_id', currentStudentId);
      else localStorage.removeItem('g2r2_student_id');
    } catch {
      // ignore
    }
  }, [currentStudentId]);

  useEffect(() => {
    try {
      if (leadGroupId) localStorage.setItem('g2r2_lead_group', leadGroupId);
      else localStorage.removeItem('g2r2_lead_group');
    } catch {
      // ignore
    }
  }, [leadGroupId]);

  useEffect(() => {
    try {
      if (activeGroupId) {
        localStorage.setItem('g2r2_active_group', activeGroupId);
        const url = new URL(window.location.href);
        url.searchParams.set('group', activeGroupId);
        window.history.replaceState({}, '', url.toString());
      } else {
        localStorage.removeItem('g2r2_active_group');
        const url = new URL(window.location.href);
        url.searchParams.delete('group');
        window.history.replaceState({}, '', url.toString());
      }
    } catch {
      // ignore
    }
  }, [activeGroupId]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  const showToast = (message, tone = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3600);
  };

  const promptInstall = async () => {
    if (!deferredPrompt) {
      showToast('Use browser menu → "Install app" or "Add to Home Screen".', 'info');
      return;
    }
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice?.outcome === 'accepted') {
      showToast('g2r2 folks installed as a standalone app.');
    }
    setDeferredPrompt(null);
  };

  const currentStudent = useMemo(
    () => data.students.find((s) => s.id === currentStudentId) || null,
    [data.students, currentStudentId]
  );

  const studentGroups = useMemo(() => {
    const ids = currentStudent?.groupIds || [];
    return data.teams.filter((t) => !t.archived && ids.includes(t.id));
  }, [data.teams, currentStudent]);

  const activeGroup = useMemo(
    () => data.teams.find((t) => t.id === activeGroupId && !t.archived) || null,
    [data.teams, activeGroupId]
  );

  const leadGroup = useMemo(
    () => data.teams.find((t) => t.id === leadGroupId && !t.archived) || null,
    [data.teams, leadGroupId]
  );

  // Auth Actions
  const matchCredentials = (stateSnapshot, ident, pass) => {
    const adminMatch = ADMIN_ACCOUNTS.find(
      (a) =>
        (a.username?.toLowerCase() === ident ||
          a.name?.toLowerCase() === ident ||
          a.email?.toLowerCase() === ident) &&
        a.password === pass
    );
    if (adminMatch) return { type: 'admin', account: adminMatch };

    const leadMatch = stateSnapshot.teams.find(
      (t) =>
        !t.archived &&
        (t.leadName?.trim().toLowerCase() === ident ||
          t.leadUsername?.trim().toLowerCase() === ident ||
          t.leadEmail?.toLowerCase() === ident) &&
        t.temporaryPassword === pass
    );
    if (leadMatch) return { type: 'lead', team: leadMatch };

    const studentMatch = stateSnapshot.students.find(
      (s) =>
        (s.username?.trim().toLowerCase() === ident ||
          s.name?.trim().toLowerCase() === ident ||
          (s.email && s.email.trim().toLowerCase() === ident)) &&
        s.password === pass
    );
    if (studentMatch) return { type: 'student', student: studentMatch };

    return null;
  };

  const signInWithCredentials = async (identifierInput, passwordInput) => {
    const ident = String(identifierInput || '').trim().toLowerCase();
    const pass = String(passwordInput || '');
    if (!ident || !pass) {
      return { ok: false, error: 'Please enter your username and password.' };
    }

    const match = matchCredentials(latestDataRef.current, ident, pass);

    if (match?.type === 'admin') {
      setAdminPage('teams');
      setAuthRole('admin');
      showToast(`Signed in as ${match.account.name}.`);
      return { ok: true, role: 'admin' };
    }

    if (match?.type === 'lead') {
      setLeadGroupId(match.team.id);
      setLeadPage('dashboard');
      setAuthRole('lead');
      showToast(`Signed in to ${match.team.name}.`);
      return { ok: true, role: 'lead' };
    }

    if (match?.type === 'student') {
      setCurrentStudentId(match.student.id);
      if (match.student.groupIds.length === 1) {
        setActiveGroupId(match.student.groupIds[0]);
        setStudentPage('tasks');
      } else {
        setActiveGroupId(null);
        setStudentPage('overview');
      }
      setAuthRole('student');
      showToast(`Welcome back, ${match.student.name}.`);
      return { ok: true, role: 'student' };
    }

    return { ok: false, error: 'Invalid credentials. Check your username and password.' };
  };

  const signOut = () => {
    setAuthRole(null);
    setActiveGroupId(null);
    setLeadGroupId(null);
    setStudentPage('overview');
  };

  // Student Workspace Navigation
  const selectGroup = (groupId, targetPage = 'tasks') => {
    setActiveGroupId(groupId);
    setStudentPage(targetPage);
    setRedirectNotice(false);
  };

  const clearGroupToOverview = (withRedirectBanner = false) => {
    setActiveGroupId(null);
    setStudentPage('overview');
    setRedirectNotice(withRedirectBanner);
  };

  const markAllNotificationsRead = () => {
    applyLocalChange((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const submitTaskEvidence = ({ taskId, link, images, notes }) => {
    if (!activeGroupId || !currentStudent) return;
    applyLocalChange(
      (prev) => {
        const existing = prev.submissions.find(
          (s) => s.taskId === taskId && s.studentId === currentStudent.id
        );
        const nextVer = existing ? `v${parseInt(existing.version.replace('v', ''), 10) + 1}` : 'v1';
        const newSub = {
          id: existing ? existing.id : makeId('sub'),
          taskId,
          groupId: activeGroupId,
          studentId: currentStudent.id,
          studentName: currentStudent.name,
          studentInitials: currentStudent.initials,
          version: nextVer,
          status: 'Submitted',
          link,
          images,
          notes,
          leadNote: '',
          submittedAt: new Date().toISOString().slice(0, 10),
        };
        const nextSubs = existing
          ? prev.submissions.map((s) => (s.id === existing.id ? newSub : s))
          : [newSub, ...prev.submissions];
        return { ...prev, submissions: nextSubs };
      },
      { immediate: true }
    );
    showToast('Evidence submitted for Team Lead review.');
  };

  const publishBuild = ({ title, link, techStack }) => {
    if (!activeGroupId || !currentStudent) return;
    const item = {
      id: makeId('build'),
      groupId: activeGroupId,
      studentId: currentStudent.id,
      studentName: currentStudent.name,
      title,
      link,
      techStack,
      date: new Date().toISOString().slice(0, 10),
    };
    applyLocalChange((prev) => ({ ...prev, builds: [item, ...prev.builds] }), {
      immediate: true,
    });
    showToast('Build published to team showcase.');
  };

  const deleteBuild = (buildId) => {
    applyLocalChange(
      (prev) => ({
        ...prev,
        builds: prev.builds.filter((b) => b.id !== buildId),
      }),
      { immediate: true }
    );
    showToast('Build removed from your showcase.', 'info');
  };

  const rsvpMeetup = (meetupId, status) => {
    if (!currentStudent) return;
    applyLocalChange((prev) => ({
      ...prev,
      meetups: prev.meetups.map((m) =>
        m.id === meetupId
          ? { ...m, rsvps: { ...m.rsvps, [currentStudent.id]: status } }
          : m
      ),
    }));
    showToast(`RSVP updated: ${status}`);
  };

  const submitTalkRequest = ({ topic, preferredSpeaker, reason }) => {
    if (!activeGroup || !currentStudent) return;
    const newTalk = {
      id: makeId('talk'),
      groupId: activeGroup.id,
      teamName: activeGroup.name,
      requesterId: currentStudent.id,
      requesterName: currentStudent.name,
      topic,
      preferredSpeaker: preferredSpeaker || 'Open to Lead suggestion',
      reason,
      status: 'Pending',
      votes: [currentStudent.id],
      proposedDate: '',
      scheduledDate: '',
      scheduledTime: '',
      leadNote: '',
      adminDeclineReason: '',
      requestedAt: `${new Date().toISOString().slice(0, 10)} · Just now`,
      ratings: {},
    };
    applyLocalChange((prev) => ({ ...prev, talks: [newTalk, ...prev.talks] }), {
      immediate: true,
    });
    showToast('Talk request submitted to your Team Lead.');
  };

  const toggleTalkVote = (talkId) => {
    if (!currentStudent) return;
    applyLocalChange((prev) => ({
      ...prev,
      talks: prev.talks.map((t) => {
        if (t.id !== talkId) return t;
        const has = t.votes.includes(currentStudent.id);
        return {
          ...t,
          votes: has
            ? t.votes.filter((id) => id !== currentStudent.id)
            : [...t.votes, currentStudent.id],
        };
      }),
    }));
  };

  const rateCompletedTalk = (talkId, stars, comment) => {
    if (!currentStudent) return;
    applyLocalChange((prev) => ({
      ...prev,
      talks: prev.talks.map((t) =>
        t.id === talkId
          ? {
              ...t,
              ratings: {
                ...(t.ratings || {}),
                [currentStudent.id]: { stars, comment },
              },
            }
          : t
      ),
    }));
    showToast('Thank you for rating this session.');
  };

  const submitWikiProposal = ({ summary, contentText }) => {
    if (!activeGroupId || !currentStudent) return;
    const currentWiki = data.wikis[activeGroupId] || { revision: 'rev-1' };
    const proposedGuidelines = contentText
      .split('\n')
      .map((line) => line.replace(/^\d+[\).\s]+/, '').trim())
      .filter(Boolean);
    const proposal = {
      id: makeId('wp'),
      groupId: activeGroupId,
      authorId: currentStudent.id,
      authorName: currentStudent.name,
      baseRevision: currentWiki.revision,
      summary,
      proposedGuidelines,
      status: 'pending',
      leadNote: '',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    applyLocalChange(
      (prev) => ({
        ...prev,
        wikiProposals: [proposal, ...prev.wikiProposals],
      }),
      { immediate: true }
    );
    showToast('Wiki edit proposal submitted for Lead approval.');
  };

  // Lead Actions
  const syncSkillsFromTags = (prevSkills, groupId, tags) => {
    const existingNames = new Set(
      prevSkills.filter((s) => s.groupId === groupId).map((s) => s.name.toLowerCase())
    );
    const added = [];
    tags.forEach((rawTag) => {
      const clean = rawTag.trim();
      if (!clean || existingNames.has(clean.toLowerCase())) return;
      existingNames.add(clean.toLowerCase());
      added.push({
        id: makeId('sk'),
        groupId,
        name: clean,
        category: 'Synced from Jobs',
        description: `Automatically synced from job role tags in ${groupId}.`,
        status: 'Active',
        history: ['Synced from Jobs module'],
      });
    });
    return added.length ? [...prevSkills, ...added] : prevSkills;
  };

  const saveJob = (jobInput, editingId = null) => {
    const normalizedTags = Array.from(
      new Set(
        String(jobInput.skillsText || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      )
    );
    const payload = {
      id: editingId || makeId('job'),
      groupId: leadGroupId,
      title: jobInput.title,
      company: jobInput.company,
      location: jobInput.location,
      type: jobInput.type,
      link: jobInput.link,
      description: jobInput.description,
      skills: normalizedTags,
    };
    applyLocalChange(
      (prev) => ({
        ...prev,
        jobs: editingId
          ? prev.jobs.map((j) => (j.id === editingId ? payload : j))
          : [payload, ...prev.jobs],
        skills: syncSkillsFromTags(prev.skills, leadGroupId, normalizedTags),
      }),
      { immediate: true }
    );
    showToast(editingId ? 'Job post updated & skills synced.' : 'Job post added & skills synced.');
  };

  const deleteJob = (jobId) => {
    applyLocalChange(
      (prev) => ({ ...prev, jobs: prev.jobs.filter((j) => j.id !== jobId) }),
      { immediate: true }
    );
    showToast('Job post deleted.', 'info');
  };

  const addSkill = ({ name, category, description }) => {
    const item = {
      id: makeId('sk'),
      groupId: leadGroupId,
      name: name.trim(),
      category: category.trim() || 'Core',
      description: description.trim(),
      status: 'Active',
      history: ['Added to group catalog'],
    };
    applyLocalChange((prev) => ({ ...prev, skills: [item, ...prev.skills] }), {
      immediate: true,
    });
    showToast(`Skill "${item.name}" added.`);
  };

  const renameSkill = (skillId, newName) => {
    if (!newName.trim()) return;
    applyLocalChange((prev) => ({
      ...prev,
      skills: prev.skills.map((s) =>
        s.id === skillId
          ? {
              ...s,
              name: newName.trim(),
              history: [`Renamed from "${s.name}"`, ...(s.history || [])],
            }
          : s
      ),
    }));
    showToast('Skill renamed.');
  };

  const createTask = (taskInput) => {
    const item = {
      id: makeId('task'),
      groupId: leadGroupId,
      title: taskInput.title,
      type: taskInput.type,
      dueDate: taskInput.dueDate,
      instructions: taskInput.instructions,
      linkedSkills: taskInput.linkedSkills,
      referenceLinks: [],
      requireEvidence: taskInput.requireEvidence,
      createdBy: leadGroup?.leadName || 'Team Lead',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    applyLocalChange((prev) => ({ ...prev, tasks: [item, ...prev.tasks] }), {
      immediate: true,
    });
    showToast(`${taskInput.type} published to team workspace.`);
  };

  const reviewSubmission = (submissionId, status, leadNote) => {
    applyLocalChange(
      (prev) => ({
        ...prev,
        submissions: prev.submissions.map((s) =>
          s.id === submissionId ? { ...s, status, leadNote } : s
        ),
      }),
      { immediate: true }
    );
    showToast(`Submission marked as ${status}.`);
  };

  const scheduleMeetup = ({ title, location, date, time, meetingLink }) => {
    const format = meetingLink ? 'Online' : 'In-person';
    const item = {
      id: makeId('meet'),
      groupId: leadGroupId,
      teamName: leadGroup?.name || 'Team',
      leadName: leadGroup?.leadName || 'Team Lead',
      title,
      description: `Cohort meetup led by ${leadGroup?.leadName || 'Team Lead'}.`,
      date,
      time: time || '05:00 PM',
      startAt: `${date}T17:00:00`,
      endAt: `${date}T18:00:00`,
      format,
      location: location || 'Online Room',
      meetingLink: meetingLink || '',
      linkEnabled: Boolean(meetingLink),
      status: 'Scheduled',
      notes: '',
      rsvps: {},
      attendance: {},
    };
    applyLocalChange((prev) => ({ ...prev, meetups: [item, ...prev.meetups] }), {
      immediate: true,
    });
    showToast('Meetup scheduled on calendar.');
  };

  const updateMeetup = (meetupId, patch) => {
    applyLocalChange(
      (prev) => ({
        ...prev,
        meetups: prev.meetups.map((m) => (m.id === meetupId ? { ...m, ...patch } : m)),
      }),
      { immediate: true }
    );
    showToast('Meetup updated.');
  };

  const cancelMeetup = (meetupId) => {
    applyLocalChange(
      (prev) => ({
        ...prev,
        meetups: prev.meetups.filter((m) => m.id !== meetupId),
      }),
      { immediate: true }
    );
    showToast('Meetup cancelled.', 'info');
  };

  const createLeadTalk = ({ topic, preferredSpeaker, reason, proposedDate }) => {
    const item = {
      id: makeId('talk'),
      groupId: leadGroupId,
      teamName: leadGroup?.name || 'Team',
      requesterId: 'lead',
      requesterName: `${leadGroup?.leadName || 'Team Lead'} (Lead)`,
      topic,
      preferredSpeaker: preferredSpeaker || leadGroup?.leadName || 'Team Lead',
      reason,
      status: 'Lead approved',
      votes: [],
      proposedDate,
      scheduledDate: proposedDate,
      scheduledTime: '06:00 PM',
      leadNote: 'Proposed by Team Lead for Admin confirmation.',
      adminDeclineReason: '',
      requestedAt: `${new Date().toISOString().slice(0, 10)} · Just now`,
      ratings: {},
    };
    applyLocalChange((prev) => ({ ...prev, talks: [item, ...prev.talks] }), {
      immediate: true,
    });
    showToast('Talk sent to Admin Hub for final confirmation.');
  };

  const reviewTalkRequest = (talkId, decision, proposedDate, leadNote) => {
    applyLocalChange(
      (prev) => ({
        ...prev,
        talks: prev.talks.map((t) => {
          if (t.id !== talkId) return t;
          if (decision === 'approve') {
            return {
              ...t,
              status: 'Lead approved',
              proposedDate,
              scheduledDate: proposedDate,
              scheduledTime: t.scheduledTime || '06:00 PM',
              leadNote,
            };
          }
          return { ...t, status: 'Rejected', leadNote };
        }),
      }),
      { immediate: true }
    );
    showToast(
      decision === 'approve'
        ? 'Approved and forwarded to Admin Hub TalkUps.'
        : 'Talk request rejected.',
      decision === 'approve' ? 'success' : 'info'
    );
  };

  const reviewWikiProposal = (proposalId, decision, leadNote) => {
    applyLocalChange(
      (prev) => {
        const target = prev.wikiProposals.find((p) => p.id === proposalId);
        if (!target) return prev;
        let nextWikis = prev.wikis;
        if (decision === 'approved') {
          const current = prev.wikis[target.groupId] || { revision: 'rev-0', guidelines: [] };
          const revNum = parseInt(current.revision.replace('rev-', ''), 10) || 1;
          nextWikis = {
            ...prev.wikis,
            [target.groupId]: {
              revision: `rev-${revNum + 1}`,
              updatedBy: `${leadGroup?.leadName || 'Team Lead'} (Lead)`,
              updatedAt: new Date().toISOString().slice(0, 10),
              guidelines: target.proposedGuidelines,
            },
          };
        }
        return {
          ...prev,
          wikis: nextWikis,
          wikiProposals: prev.wikiProposals.map((p) =>
            p.id === proposalId ? { ...p, status: decision, leadNote } : p
          ),
        };
      },
      { immediate: true }
    );
    showToast(
      decision === 'approved' ? 'Wiki proposal published as live revision.' : 'Wiki proposal rejected.',
      decision === 'approved' ? 'success' : 'info'
    );
  };

  const createStudentByLead = async ({ name, password }) => {
    if (!leadGroupId) {
      return { ok: false, error: 'No active team found for this Lead.' };
    }
    const cleanName = String(name || '').trim();
    const cleanPassword = String(password || '');
    if (!cleanName) {
      return { ok: false, error: 'Please enter a student name.' };
    }
    if (cleanPassword.length < 4) {
      return { ok: false, error: 'Password must be at least 4 characters.' };
    }

    const ident = cleanName.toLowerCase();
    const existing = latestDataRef.current.students.find(
      (s) =>
        s.username?.trim().toLowerCase() === ident ||
        s.name?.trim().toLowerCase() === ident
    );
    if (existing) {
      return {
        ok: false,
        error: 'A student with this username already exists. Please use a unique name.',
      };
    }

    const newStu = {
      id: makeId('stu'),
      name: cleanName,
      username: cleanName,
      initials: getInitials(cleanName),
      email: '',
      password: cleanPassword,
      college: leadGroup?.name || 'Cohort 2026',
      groupIds: [leadGroupId],
      createdByLead: leadGroup?.leadName || 'Team Lead',
      createdByTeamId: leadGroupId,
      createdAt: new Date().toISOString().slice(0, 10),
      lastActiveDaysAgo: 0,
    };

    await applyLocalChange(
      (prev) => ({ ...prev, students: [newStu, ...prev.students] }),
      { immediate: true }
    );
    showToast(`Added ${cleanName} to ${leadGroup?.name || 'team'}.`);
    return { ok: true, student: newStu };
  };

  // Admin Actions
  const addTeam = async ({ name, leadName, temporaryPassword, description }) => {
    const id = makeId('team');
    const cleanLeadName = String(leadName || '').trim();
    const item = {
      id,
      name,
      leadId: makeId('lead'),
      leadName: cleanLeadName,
      leadUsername: cleanLeadName,
      leadEmail: '',
      temporaryPassword: temporaryPassword || 'lead123',
      description,
      icon: 'groups',
      progress: 0,
      archived: false,
    };
    await applyLocalChange(
      (prev) => ({ ...prev, teams: [item, ...prev.teams] }),
      { immediate: true }
    );
    showToast(`Team "${name}" created. Lead login: ${cleanLeadName}`);
  };

  const updateTeam = async (teamId, patch) => {
    await applyLocalChange(
      (prev) => ({
        ...prev,
        teams: prev.teams.map((t) => {
          if (t.id !== teamId) return t;
          const nextLeadName = String(patch.leadName ?? t.leadName).trim();
          return {
            ...t,
            ...patch,
            leadName: nextLeadName,
            leadUsername: nextLeadName,
            temporaryPassword: patch.temporaryPassword
              ? patch.temporaryPassword
              : t.temporaryPassword,
          };
        }),
      }),
      { immediate: true }
    );
    showToast('Team details updated.');
  };

  const archiveTeam = (teamId) => {
    applyLocalChange(
      (prev) => ({
        ...prev,
        teams: prev.teams.map((t) => (t.id === teamId ? { ...t, archived: true } : t)),
      }),
      { immediate: true }
    );
    showToast('Team archived.', 'info');
  };

  const transferStudent = (studentId, fromTeamId, toTeamId) => {
    applyLocalChange(
      (prev) => ({
        ...prev,
        students: prev.students.map((s) => {
          if (s.id !== studentId) return s;
          const filtered = s.groupIds.filter((id) => id !== fromTeamId);
          return {
            ...s,
            groupIds: filtered.includes(toTeamId) ? filtered : [...filtered, toTeamId],
          };
        }),
      }),
      { immediate: true }
    );
    showToast('Student transferred to destination team.');
  };

  const removeStudentFromTeam = (studentId, teamId) => {
    applyLocalChange(
      (prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === studentId
            ? { ...s, groupIds: s.groupIds.filter((id) => id !== teamId) }
            : s
        ),
      }),
      { immediate: true }
    );
    showToast('Student removed from team.', 'info');
  };

  const acceptTalkUp = (talkId) => {
    applyLocalChange(
      (prev) => ({
        ...prev,
        talks: prev.talks.map((t) =>
          t.id === talkId
            ? {
                ...t,
                status: 'Scheduled',
                scheduledDate: t.scheduledDate || t.proposedDate || '2026-12-13',
                scheduledTime: t.scheduledTime || '06:00 PM',
                meetingLink: t.meetingLink || 'https://meet.google.com/g2r2-talkup-live',
              }
            : t
        ),
      }),
      { immediate: true }
    );
    showToast('TalkUp accepted and added to cohort calendar.');
  };

  const declineTalkUp = (talkId, reason) => {
    applyLocalChange(
      (prev) => ({
        ...prev,
        talks: prev.talks.map((t) =>
          t.id === talkId
            ? { ...t, status: 'Rejected', adminDeclineReason: reason }
            : t
        ),
      }),
      { immediate: true }
    );
    showToast('TalkUp declined with feedback sent to student.', 'info');
  };

  const clearAllData = async () => {
    const fresh = buildDefaultState();
    await applyLocalChange(fresh, { immediate: true });
    setCurrentStudentId(null);
    setActiveGroupId(null);
    setLeadGroupId(null);
    showToast('All workspace data cleared.', 'info');
  };

  const value = {
    data,
    authRole,
    setAuthRole,
    currentStudent,
    studentGroups,
    activeGroupId,
    activeGroup,
    studentPage,
    setStudentPage,
    studentHubTab,
    setStudentHubTab,
    redirectNotice,
    setRedirectNotice,
    leadGroupId,
    setLeadGroupId,
    leadGroup,
    leadPage,
    setLeadPage,
    leadMeetupsTab,
    setLeadMeetupsTab,
    adminPage,
    setAdminPage,
    adminHubTab,
    setAdminHubTab,
    toast,
    showToast,
    isOnline,
    canInstall: Boolean(deferredPrompt),
    promptInstall,
    signInWithCredentials,
    signOut,
    selectGroup,
    clearGroupToOverview,
    markAllNotificationsRead,
    submitTaskEvidence,
    publishBuild,
    deleteBuild,
    rsvpMeetup,
    submitTalkRequest,
    toggleTalkVote,
    rateCompletedTalk,
    submitWikiProposal,
    saveJob,
    deleteJob,
    addSkill,
    renameSkill,
    createTask,
    reviewSubmission,
    scheduleMeetup,
    updateMeetup,
    cancelMeetup,
    createLeadTalk,
    reviewTalkRequest,
    reviewWikiProposal,
    createStudentByLead,
    addTeam,
    updateTeam,
    archiveTeam,
    transferStudent,
    removeStudentFromTeam,
    acceptTalkUp,
    declineTalkUp,
    clearAllData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
