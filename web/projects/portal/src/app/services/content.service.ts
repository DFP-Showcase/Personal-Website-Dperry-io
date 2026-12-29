import { Injectable, inject } from '@angular/core';
import {
  Firestore,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from '@angular/fire/firestore';
import { Functions, httpsCallable } from '@angular/fire/functions';
import { Storage, getDownloadURL, ref, uploadBytes } from '@angular/fire/storage';
import type {
  JournalPostItem,
  KnowledgeSourceItem,
  ProjectItem,
  ZenoLimitsDoc,
} from 'zeno-ui';
import { DFP_SHOWCASE_ORG, SEED_PROJECTS } from '../data/profile-seed.data';
import { stripImageExif } from '../utils/image-sanitize';

interface GitHubOrgRepo {
  name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  topics?: string[];
  archived?: boolean;
  pushed_at?: string;
  created_at?: string;
}

export interface IngestLinkedInResult {
  success: boolean;
  sourceId: string;
  title: string;
  rolesCount: number;
  skillsCount: number;
  rawTextLength: number;
}

@Injectable({
  providedIn: 'root',
})
export class ContentService {
  private readonly firestore = inject(Firestore);
  private readonly storage = inject(Storage);
  private readonly functions = inject(Functions);

  // ---------- Public Portfolio & Journal Queries ----------

  async getPublishedProjects(onlyFeatured = false): Promise<ProjectItem[]> {
    const col = collection(this.firestore, 'projects');
    const q = onlyFeatured
      ? query(
          col,
          where('status', '==', 'published'),
          where('featured', '==', true),
          orderBy('year', 'desc')
        )
      : query(col, where('status', '==', 'published'), orderBy('year', 'desc'));

    try {
      const snap = await getDocs(q);
      if (!snap.empty) {
        return snap.docs.map((d) => ({ id: d.id, ...(d.data() as ProjectItem) }));
      }
    } catch {
      // Fall back to curated DFP-Showcase catalog if Firestore is not yet seeded or indexed
    }

    return onlyFeatured ? SEED_PROJECTS.filter((p) => p.featured) : [...SEED_PROJECTS];
  }

  async getProjectBySlug(slug: string): Promise<ProjectItem | null> {
    try {
      const q = query(
        collection(this.firestore, 'projects'),
        where('status', '==', 'published'),
        where('slug', '==', slug),
        limit(1)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        const d = snap.docs[0];
        return { id: d.id, ...(d.data() as ProjectItem) };
      }
    } catch {
      // Fall back to curated DFP-Showcase catalog
    }

    return SEED_PROJECTS.find((p) => p.slug === slug) ?? null;
  }

  async getPublishedJournalPosts(maxItems?: number): Promise<JournalPostItem[]> {
    const col = collection(this.firestore, 'journal_posts');
    const constraints = [
      where('status', '==', 'published'),
      orderBy('publishedAt', 'desc'),
      ...(maxItems ? [limit(maxItems)] : []),
    ];
    const snap = await getDocs(query(col, ...constraints));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as JournalPostItem) }));
  }

  async getJournalPostBySlug(slug: string): Promise<JournalPostItem | null> {
    const q = query(
      collection(this.firestore, 'journal_posts'),
      where('status', '==', 'published'),
      where('slug', '==', slug),
      limit(1)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return { id: d.id, ...(d.data() as JournalPostItem) };
  }

  // ---------- Owner CMS Queries & Mutations ----------

  async getAllProjectsForAdmin(): Promise<ProjectItem[]> {
    const q = query(collection(this.firestore, 'projects'), orderBy('updatedAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as ProjectItem) }));
  }

  async getAllJournalPostsForAdmin(): Promise<JournalPostItem[]> {
    const q = query(collection(this.firestore, 'journal_posts'), orderBy('updatedAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as JournalPostItem) }));
  }

  async saveProject(project: ProjectItem): Promise<string> {
    const id = project.id?.trim() || project.slug;
    const refDoc = doc(this.firestore, `projects/${id}`);
    const existing = await getDoc(refDoc);

    const payload: Record<string, unknown> = {
      id,
      slug: project.slug,
      title: project.title,
      summary: project.summary,
      bodyMarkdown: project.bodyMarkdown,
      languages: project.languages && project.languages.length > 0 ? project.languages : null,
      platforms: project.platforms && project.platforms.length > 0 ? project.platforms : null,
      techStack: project.techStack,
      repoUrl: project.repoUrl?.trim() || null,
      liveUrl: project.liveUrl?.trim() || null,
      coverImageUrl: project.coverImageUrl?.trim() || null,
      featured: Boolean(project.featured),
      status: project.status,
      year: Number(project.year),
      updatedAt: serverTimestamp(),
    };

    if (!existing.exists()) {
      payload['createdAt'] = serverTimestamp();
    } else if (existing.data()?.['createdAt']) {
      payload['createdAt'] = existing.data()?.['createdAt'];
    }

    await setDoc(refDoc, payload);
    return id;
  }

  async deleteProject(id: string): Promise<void> {
    await deleteDoc(doc(this.firestore, `projects/${id}`));
  }

  async saveJournalPost(post: JournalPostItem): Promise<string> {
    const id = post.id?.trim() || post.slug;
    const refDoc = doc(this.firestore, `journal_posts/${id}`);
    const existing = await getDoc(refDoc);

    const payload: Record<string, unknown> = {
      id,
      slug: post.slug,
      title: post.title,
      subtitle: post.subtitle ?? '',
      category: post.category,
      tags: post.tags ?? [],
      bodyMarkdown: post.bodyMarkdown ?? '',
      coverImageUrl: post.coverImageUrl?.trim() || null,
      gallery: post.gallery && post.gallery.length > 0 ? post.gallery : null,
      tripMeta: post.tripMeta ?? null,
      status: post.status,
      updatedAt: serverTimestamp(),
    };

    if (!existing.exists()) {
      payload['createdAt'] = serverTimestamp();
    } else if (existing.data()?.['createdAt']) {
      payload['createdAt'] = existing.data()?.['createdAt'];
    }

    if (post.status === 'published') {
      payload['publishedAt'] = existing.data()?.['publishedAt'] ?? serverTimestamp();
    } else if (existing.data()?.['publishedAt']) {
      payload['publishedAt'] = existing.data()?.['publishedAt'];
    }

    await setDoc(refDoc, payload);
    return id;
  }

  async deleteJournalPost(id: string): Promise<void> {
    await deleteDoc(doc(this.firestore, `journal_posts/${id}`));
  }

  async uploadMediaFile(
    targetCollection: 'projects' | 'journal_posts',
    docId: string,
    file: File
  ): Promise<string> {
    const sanitized = await stripImageExif(file);
    const baseName = file.name
      .replace(/\.[^.]+$/, '')
      .replace(/[^A-Za-z0-9._-]/g, '_')
      .slice(0, 60);
    const storagePath = `media/${targetCollection}/${docId}/${Date.now()}_${baseName || 'photo'}.${sanitized.extension}`;
    const storageRef = ref(this.storage, storagePath);
    await uploadBytes(storageRef, sanitized.blob, {
      contentType: sanitized.contentType,
    });
    return getDownloadURL(storageRef);
  }

  async seedStarterProjects(projects: ProjectItem[]): Promise<number> {
    let created = 0;
    for (const project of projects) {
      const id = project.id?.trim() || project.slug;
      const existing = await getDoc(doc(this.firestore, `projects/${id}`));
      if (!existing.exists()) {
        await this.saveProject(project);
        created++;
      }
    }
    return created;
  }

  /**
   * Fetches public repositories from the GitHub DFP-Showcase organization and
   * imports any new repositories into Firestore as published projects.
   */
  async syncPublicDfpShowcaseRepos(): Promise<number> {
    const response = await fetch(
      `https://api.github.com/orgs/${DFP_SHOWCASE_ORG}/repos?per_page=100&sort=updated`,
      { headers: { Accept: 'application/vnd.github+json' } }
    );
    if (!response.ok) {
      throw new Error(`GitHub API returned ${response.status} while reading ${DFP_SHOWCASE_ORG}.`);
    }

    const repos = (await response.json()) as GitHubOrgRepo[];
    let created = 0;

    for (const repo of repos) {
      if (repo.archived) continue;
      const slug = repo.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      if (!slug) continue;

      const existing = await getDoc(doc(this.firestore, `projects/${slug}`));
      if (existing.exists()) continue;

      const techStack = Array.from(
        new Set([
          ...(repo.language ? [repo.language] : []),
          ...(Array.isArray(repo.topics) ? repo.topics : []),
        ])
      ).slice(0, 12);

      const dateStr = repo.pushed_at || repo.created_at;
      const parsedYear = dateStr ? new Date(dateStr).getUTCFullYear() : new Date().getUTCFullYear();
      const year = Number.isFinite(parsedYear) ? parsedYear : new Date().getUTCFullYear();
      const summary =
        repo.description?.trim() || `Repository from the ${DFP_SHOWCASE_ORG} GitHub organization.`;
      const liveUrl =
        repo.homepage && /^https?:\/\//i.test(repo.homepage.trim()) ? repo.homepage.trim() : null;

      await this.saveProject({
        id: slug,
        slug,
        title: repo.name.replace(/[-_]+/g, ' '),
        summary,
        bodyMarkdown: `${summary}\n\nSynced from [${DFP_SHOWCASE_ORG}/${repo.name}](${repo.html_url}).`,
        languages: repo.language ? [repo.language] : [],
        platforms: ['Web'],
        techStack: techStack.length > 0 ? techStack : ['GitHub'],
        repoUrl: repo.html_url,
        liveUrl,
        coverImageUrl: null,
        featured: false,
        status: 'published',
        year,
      });
      created++;
    }

    return created;
  }

  // ---------- Zeno Knowledge Base & Limits ----------

  async getAllKnowledgeSources(): Promise<KnowledgeSourceItem[]> {
    const snap = await getDocs(collection(this.firestore, 'knowledge_sources'));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as KnowledgeSourceItem) }));
  }

  async saveKnowledgeSource(source: KnowledgeSourceItem): Promise<void> {
    const id = source.id?.trim() || 'persona';
    const refDoc = doc(this.firestore, `knowledge_sources/${id}`);
    const existing = await getDoc(refDoc);

    const payload: Record<string, unknown> = {
      id,
      type: source.type || 'persona',
      title: source.title,
      rawText: source.rawText,
      updatedAt: serverTimestamp(),
    };
    if (source.structuredData) {
      payload['structuredData'] = source.structuredData;
    }
    if (!existing.exists()) {
      payload['createdAt'] = serverTimestamp();
    } else if (existing.data()?.['createdAt']) {
      payload['createdAt'] = existing.data()?.['createdAt'];
    }

    await setDoc(refDoc, payload);
  }

  async ingestLinkedIn(input: {
    pdfBase64?: string;
    rawText?: string;
    title?: string;
  }): Promise<IngestLinkedInResult> {
    const callable = httpsCallable<typeof input, IngestLinkedInResult>(
      this.functions,
      'ingestLinkedInProfile'
    );
    const res = await callable(input);
    return res.data;
  }

  async getZenoLimits(): Promise<ZenoLimitsDoc> {
    const snap = await getDoc(doc(this.firestore, 'config/zeno_limits'));
    if (!snap.exists()) {
      return {
        enabled: true,
        dailyLimit: 500,
        hourlyPerVisitorLimit: 15,
        dailyPerVisitorLimit: 40,
      };
    }
    return snap.data() as ZenoLimitsDoc;
  }

  async saveZenoLimits(limits: ZenoLimitsDoc): Promise<void> {
    const payload: Record<string, unknown> = {
      enabled: Boolean(limits.enabled),
      updatedAt: serverTimestamp(),
    };
    if (typeof limits.dailyLimit === 'number') payload['dailyLimit'] = limits.dailyLimit;
    if (typeof limits.hourlyPerVisitorLimit === 'number') {
      payload['hourlyPerVisitorLimit'] = limits.hourlyPerVisitorLimit;
    }
    if (typeof limits.dailyPerVisitorLimit === 'number') {
      payload['dailyPerVisitorLimit'] = limits.dailyPerVisitorLimit;
    }
    if (limits.pauseMessage !== undefined) payload['pauseMessage'] = limits.pauseMessage;
    if (limits.reason !== undefined) payload['reason'] = limits.reason;

    await setDoc(doc(this.firestore, 'config/zeno_limits'), payload, { merge: true });
  }

  async reindexAllPublishedContent(): Promise<number> {
    let touched = 0;
    const [projects, posts, sources] = await Promise.all([
      this.getAllProjectsForAdmin(),
      this.getAllJournalPostsForAdmin(),
      this.getAllKnowledgeSources(),
    ]);

    for (const p of projects) {
      if (p.status === 'published' && p.id) {
        await this.saveProject(p);
        touched++;
      }
    }
    for (const post of posts) {
      if (post.status === 'published' && post.id) {
        await this.saveJournalPost(post);
        touched++;
      }
    }
    for (const src of sources) {
      if (src.id) {
        await this.saveKnowledgeSource(src);
        touched++;
      }
    }
    return touched;
  }
}
