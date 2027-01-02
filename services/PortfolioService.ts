/**
 * @fileoverview Servicio de orquestación del portafolio: expone tanto `/api/summary`
 * (compatibilidad legacy) como `/api/portfolio` (contrato unificado completo
 * consumido por Astro SSG y sincronización runtime en el cliente).
 */
import pool from '@/lib/db';
import { ExperienceModel } from '@/models/ExperienceModel';
import { ProjectModel } from '@/models/ProjectModel';
import { EducationModel } from '@/models/EducationModel';
import { RecognitionModel } from '@/models/RecognitionModel';
import { AgentWorkflowModel } from '@/models/AgentWorkflowModel';
import { ArchiveRepoModel } from '@/models/ArchiveRepoModel';
import { PortfolioMetricModel } from '@/models/PortfolioMetricModel';
import { CvDocumentModel } from '@/models/CvDocumentModel';
import { CvEntryModel } from '@/models/CvEntryModel';
import { translate } from '@/lib/translator';
import { localizeObject } from '@/constants/languages';

export class PortfolioService {
  /**
   * Obtiene el resumen completo compatible con clientes legacy (`/api/summary`).
   * Ya no descarta filas de experiencia de Fundación Universitaria Horizonte.
   */
  static async getFullSummary(lang: string = 'es') {
    const [profilesRaw, experienceRaw, projectRaw, [skillRows], educationRows, recognitionRows]: any =
      await Promise.all([
        pool.query('SELECT * FROM profile_settings ORDER BY id ASC').then(([r]: any) => r),
        ExperienceModel.getAll(lang),
        ProjectModel.getAll(true),
        pool.query('SELECT * FROM skills ORDER BY name ASC'),
        EducationModel.getAll(),
        RecognitionModel.getAll(),
      ]);

    const [profiles, experience, projects, education] = await Promise.all([
      Promise.all((profilesRaw || []).map((p: any) => this.processProfile(p, lang))),
      this.processExperience(experienceRaw || [], lang),
      this.processProjects(projectRaw || [], lang),
      this.processEducation(educationRows || [], lang),
    ]);

    const defaultProfile = profiles.find((p: any) => p?.id === 1) || profiles[0] || null;

    return {
      profile: defaultProfile,
      profiles,
      experience,
      projects,
      skills: skillRows || [],
      education,
      recognitions: recognitionRows || [],
    };
  }

  /**
   * Retorna el payload unificado del portafolio directamente desde PostgreSQL.
   * Cada consulta de tablas opcionales nuevas degrada de forma explícita si la migración
   * aún no se ha aplicado en un entorno específico.
   */
  static async getPortfolioPayload(lang: string = 'es') {
    const [
      profilesRaw,
      experienceRaw,
      projectsRaw,
      skillRows,
      educationRows,
      metricsRows,
      agentsRows,
      archiveReposRows,
      cvDocumentsRows,
      cvEntriesRows,
      recognitionRows,
    ]: any = await Promise.all([
      pool.query('SELECT * FROM profile_settings ORDER BY id ASC').then(([r]: any) => r),
      pool
        .query('SELECT * FROM experience WHERE is_active = true ORDER BY sort_order ASC, id ASC')
        .then(([r]: any) => r),
      ProjectModel.getAll(true),
      pool.query('SELECT * FROM skills ORDER BY category ASC, name ASC').then(([r]: any) => r),
      pool
        .query('SELECT * FROM education WHERE is_active = true ORDER BY sort_order ASC, id ASC')
        .then(([r]: any) => r),
      PortfolioMetricModel.getAll(true),
      AgentWorkflowModel.getAll(true),
      ArchiveRepoModel.getAll(true),
      CvDocumentModel.getAll(),
      CvEntryModel.getAll({ activeOnly: true }),
      RecognitionModel.getAll(),
    ]);

    const profileRow = (profilesRaw || []).find((p: any) => p?.id === 1) || profilesRaw?.[0] || null;
    const profile = profileRow ? await this.processProfile(profileRow, lang) : null;
    const builtCvDocuments =
      Array.isArray(cvEntriesRows) && cvEntriesRows.length > 0
        ? CvEntryModel.buildCvDocuments(cvEntriesRows)
        : cvDocumentsRows || [];

    return {
      meta: {
        updatedAt: new Date().toISOString(),
        source: 'postgresql',
        cvSource:
          Array.isArray(cvEntriesRows) && cvEntriesRows.length > 0 ? 'cv_entries' : 'cv_documents',
        lang,
      },
      profile,
      metrics: metricsRows || [],
      experience: await this.processExperience(experienceRaw || [], lang),
      education: await this.processEducation(educationRows || [], lang),
      skills: skillRows || [],
      projects: await this.processProjects(projectsRaw || [], lang),
      agents: agentsRows || [],
      archiveRepos: archiveReposRows || [],
      cvDocuments: builtCvDocuments,
      cvEntries: cvEntriesRows || [],
      recognitions: recognitionRows || [],
    };
  }

  static async getExperience() {
    return ExperienceModel.getAll();
  }
  static async addExperience(data: any) {
    return ExperienceModel.create(data);
  }
  static async deleteExperience(id: number) {
    return ExperienceModel.delete(id);
  }

  static async getProjects() {
    return ProjectModel.getAll();
  }
  static async addProject(data: any) {
    return ProjectModel.create(data);
  }
  static async deleteProject(id: number) {
    return ProjectModel.delete(id);
  }

  static async getEducation() {
    return EducationModel.getAll();
  }
  static async addEducation(data: any) {
    return EducationModel.create(data);
  }
  static async deleteEducation(id: number) {
    return EducationModel.delete(id);
  }

  static async getRecognitions() {
    return RecognitionModel.getAll();
  }
  static async addRecognition(data: any) {
    return RecognitionModel.create(data);
  }
  static async deleteRecognition(id: number) {
    return RecognitionModel.delete(id);
  }

  private static async processProfile(profile: any, lang: string) {
    if (!profile) return null;
    const localized = localizeObject(profile, ['title', 'bio', 'headline_metric'], lang);

    const [title, bio] = await Promise.all([
      !localized.title && profile.title_es ? translate(profile.title_es, lang) : localized.title,
      !localized.bio && profile.bio_es ? translate(profile.bio_es, lang) : localized.bio,
    ]);

    localized.title = title;
    localized.bio = bio;

    if (profile.metrics_json) {
      try {
        localized.metrics = JSON.parse(profile.metrics_json);
      } catch {
        localized.metrics = [];
      }
    }
    return localized;
  }

  private static async processExperience(items: any[], lang: string) {
    if (lang === 'es') return items;
    return Promise.all(
      items.map(async (item) => ({
        ...item,
        role: await translate(item.role, lang),
        description: await translate(item.description || '', lang),
        skills: await translate(item.skills || '', lang),
      }))
    );
  }

  private static async processProjects(items: any[], lang: string) {
    if (lang === 'es') return items;
    return Promise.all(
      items.map(async (item) => ({
        ...item,
        title: await translate(item.title, lang),
        description: await translate(item.description || '', lang),
        challenge: await translate(item.challenge || '', lang),
        action: await translate(item.action || '', lang),
        result: await translate(item.result || '', lang),
        tech_stack: await translate(item.tech_stack || '', lang),
      }))
    );
  }

  private static async processEducation(items: any[], lang: string) {
    if (lang === 'es') return items;
    return Promise.all(
      items.map(async (item) => ({
        ...item,
        degree: await translate(item.degree, lang),
        description: await translate(item.description || '', lang),
      }))
    );
  }
}
