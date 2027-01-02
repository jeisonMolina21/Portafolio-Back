/**
 * @fileoverview Endpoint `/api/projects/[id]`: soporta lectura pública por ID numérico o slug SEO,
 * y actualización/eliminación protegida con JWT incluyendo campos extendidos.
 */
import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';
import { verifyToken } from '@/lib/auth';
import { ProjectModel } from '@/models/ProjectModel';
import { ProjectSchema } from '@/lib/schemas';
import { validateData } from '@/lib/validation';
import { withCors, optionsResponse } from '@/lib/cors';

export async function OPTIONS(req: NextRequest) {
  return optionsResponse(req.headers.get('origin'));
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const origin = req.headers.get('origin');
  try {
    const { id } = await params;
    const isNumeric = /^\d+$/.test(id);
    const project = isNumeric
      ? await ProjectModel.getById(Number(id))
      : await ProjectModel.getBySlug(id);

    if (!project) {
      return withCors(NextResponse.json({ error: 'Project not found' }, { status: 404 }), origin);
    }
    return withCors(NextResponse.json(project, { status: 200 }), origin);
  } catch (error: any) {
    console.error('Error fetching project:', error);
    return withCors(
      NextResponse.json({ error: 'Error fetching project', details: error.message }, { status: 500 }),
      origin
    );
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const origin = req.headers.get('origin');
  try {
    const token = req.headers.get('Authorization')?.split(' ')[1];
    if (!token || !verifyToken(token)) {
      return withCors(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }), origin);
    }

    const { id } = await params;
    const body = await req.json();
    const { isValid, data, response } = await validateData(ProjectSchema, body);
    if (!isValid) return withCors(response!, origin);

    const d = data!;
    await pool.query(
      `UPDATE projects SET
        slug = $1, title = $2, description = $3, tagline = $4, stack_line = $5,
        year = $6, featured = $7, span = $8, image_url = $9, video_url = $10,
        github_url = $11, demo_url = $12, tech_stack = $13, category = $14,
        category_label = $15, challenge = $16, action = $17, result = $18,
        seo_title = $19, seo_description = $20, images = $21::jsonb,
        architecture_steps = $22::jsonb, learnings = $23::jsonb,
        technologies = $24::jsonb, repos = $25::jsonb,
        sort_order = $26, is_active = $27
      WHERE id = $28`,
      [
        d.slug ?? null,
        d.title,
        d.description,
        d.tagline ?? d.description,
        d.stack_line ?? d.tech_stack,
        d.year ?? null,
        d.featured ?? false,
        d.span ?? null,
        d.image_url,
        d.video_url ?? null,
        d.github_url ?? null,
        d.demo_url ?? null,
        d.tech_stack,
        d.category ?? 'fullstack',
        d.category_label ?? (d.category === 'automation' ? 'Automatización' : 'Fullstack'),
        d.challenge ?? null,
        d.action ?? null,
        d.result ?? null,
        d.seo_title ?? null,
        d.seo_description ?? null,
        JSON.stringify(d.images ?? []),
        JSON.stringify(d.architecture_steps ?? []),
        JSON.stringify(d.learnings ?? []),
        JSON.stringify(d.technologies ?? []),
        JSON.stringify(d.repos ?? []),
        d.sort_order ?? 0,
        d.is_active ?? true,
        id,
      ]
    );

    return withCors(NextResponse.json({ message: 'Project updated successfully' }), origin);
  } catch (error: any) {
    console.error('Error updating project:', error);
    return withCors(
      NextResponse.json({ error: 'Error updating project', details: error.message }, { status: 500 }),
      origin
    );
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const origin = req.headers.get('origin');
  try {
    const token = req.headers.get('Authorization')?.split(' ')[1];
    if (!token || !verifyToken(token)) {
      return withCors(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }), origin);
    }

    const { id } = await params;
    await pool.query('DELETE FROM projects WHERE id = $1', [id]);
    return withCors(NextResponse.json({ message: 'Project deleted successfully' }), origin);
  } catch (error: any) {
    console.error('Error deleting project:', error);
    return withCors(
      NextResponse.json({ error: 'Error deleting project', details: error.message }, { status: 500 }),
      origin
    );
  }
}
