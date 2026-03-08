/**
 * All DB queries through the Supabase client for RastamanOS Express backend.
 */

const supabase = require('../config/supabase');

// ─── Projects ────────────────────────────────────────────────────────────────

const getProjects = async (filters = {}) => {
  let query = supabase.from('projects').select('*');

  if (filters.category) {
    query = query.eq('category', filters.category);
  }
  if (filters.featured !== undefined) {
    query = query.eq('featured', filters.featured);
  }
  if (filters.limit) {
    query = query.limit(filters.limit);
  }
  if (filters.offset) {
    query = query.range(filters.offset, filters.offset + (filters.limit || 10) - 1);
  }

  query = query.order('created_at', { ascending: false });

  const { data, error } = await query;
  if (error) throw error;
  return data;
};

const getProjectBySlug = async (slug) => {
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('slug', slug)
    .single();
  if (error) throw error;
  return data;
};

const createProject = async (data) => {
  const { data: project, error } = await supabase
    .from('projects')
    .insert(data)
    .select()
    .single();
  if (error) throw error;
  return project;
};

const updateProject = async (id, data) => {
  const { data: project, error } = await supabase
    .from('projects')
    .update(data)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return project;
};

const deleteProject = async (id) => {
  const { error } = await supabase.from('projects').delete().eq('id', id);
  if (error) throw error;
  return true;
};

// ─── Skills ──────────────────────────────────────────────────────────────────

const getSkills = async (category) => {
  let query = supabase.from('skills').select('*');
  if (category) {
    query = query.eq('category', category);
  }
  query = query.order('proficiency', { ascending: false });

  const { data, error } = await query;
  if (error) throw error;
  return data;
};

const getSkillCategories = async () => {
  const { data, error } = await supabase
    .from('skills')
    .select('category')
    .order('category');
  if (error) throw error;

  const categories = [...new Set(data.map((s) => s.category))];
  return categories;
};

// ─── Experience ──────────────────────────────────────────────────────────────

const getExperience = async () => {
  const { data, error } = await supabase
    .from('experience')
    .select('*')
    .order('start_date', { ascending: false });
  if (error) throw error;
  return data;
};

const getCurrentExperience = async () => {
  const { data, error } = await supabase
    .from('experience')
    .select('*')
    .is('end_date', null)
    .order('start_date', { ascending: false });
  if (error) throw error;
  return data;
};

// ─── Contact ─────────────────────────────────────────────────────────────────

const createContactSubmission = async (data) => {
  const { data: submission, error } = await supabase
    .from('contact_submissions')
    .insert(data)
    .select()
    .single();
  if (error) throw error;
  return submission;
};

const getContactSubmissions = async (status) => {
  let query = supabase.from('contact_submissions').select('*');
  if (status) {
    query = query.eq('status', status);
  }
  query = query.order('created_at', { ascending: false });

  const { data, error } = await query;
  if (error) throw error;
  return data;
};

// ─── Analytics ───────────────────────────────────────────────────────────────

const createAnalyticsEvent = async (data) => {
  const { data: event, error } = await supabase
    .from('analytics_events')
    .insert(data)
    .select()
    .single();
  if (error) throw error;
  return event;
};

const getAnalyticsSummary = async (days = 30) => {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const { data, error } = await supabase
    .from('analytics_events')
    .select('event_type, page, created_at')
    .gte('created_at', since.toISOString());
  if (error) throw error;

  const summary = {
    totalEvents: data.length,
    byType: {},
    byPage: {},
  };

  for (const event of data) {
    summary.byType[event.event_type] = (summary.byType[event.event_type] || 0) + 1;
    if (event.page) {
      summary.byPage[event.page] = (summary.byPage[event.page] || 0) + 1;
    }
  }

  return summary;
};

// ─── Blog ────────────────────────────────────────────────────────────────────

const getBlogPosts = async (published) => {
  let query = supabase.from('blog_posts').select('*');
  if (published !== undefined) {
    query = query.eq('published', published);
  }
  query = query.order('created_at', { ascending: false });

  const { data, error } = await query;
  if (error) throw error;
  return data;
};

const getBlogBySlug = async (slug) => {
  const { data, error } = await supabase
    .from('blog_posts')
    .select('*')
    .eq('slug', slug)
    .single();
  if (error) throw error;
  return data;
};

const createBlogPost = async (data) => {
  const { data: post, error } = await supabase
    .from('blog_posts')
    .insert(data)
    .select()
    .single();
  if (error) throw error;
  return post;
};

const updateBlogPost = async (id, data) => {
  const { data: post, error } = await supabase
    .from('blog_posts')
    .update(data)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return post;
};

// ─── Live Visitors ───────────────────────────────────────────────────────────

const getLiveVisitors = async () => {
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from('live_visitors')
    .select('*')
    .gte('last_seen', fiveMinutesAgo);
  if (error) throw error;
  return data;
};

const upsertLiveVisitor = async (data) => {
  const { data: visitor, error } = await supabase
    .from('live_visitors')
    .upsert(data, { onConflict: 'session_id' })
    .select()
    .single();
  if (error) throw error;
  return visitor;
};

const removeLiveVisitor = async (sessionId) => {
  const { error } = await supabase
    .from('live_visitors')
    .delete()
    .eq('session_id', sessionId);
  if (error) throw error;
  return true;
};

module.exports = {
  getProjects,
  getProjectBySlug,
  createProject,
  updateProject,
  deleteProject,
  getSkills,
  getSkillCategories,
  getExperience,
  getCurrentExperience,
  createContactSubmission,
  getContactSubmissions,
  createAnalyticsEvent,
  getAnalyticsSummary,
  getBlogPosts,
  getBlogBySlug,
  createBlogPost,
  updateBlogPost,
  getLiveVisitors,
  upsertLiveVisitor,
  removeLiveVisitor,
};
