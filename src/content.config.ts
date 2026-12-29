import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const works = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/works' }),
  schema: z.object({
    title: z.string(),
    location: z.string().optional(),
    description: z.string().optional(),
    short: z.string().optional(),
    date: z.string(),
    sortOrder: z.number().optional(),
    client: z.string().optional(),
    image_layout: z.enum(['1-1', '1-2', '1-3', '1-3e', '1-4', '1-4w', '1-5']).optional(),
    image_dir: z.string(),
    // Optionales Karten-Preview-Bild (bewusst gewaehlter Crop), Pfad relativ zu
    // /src/assets, z.B. "himmelsband/preview.jpg".
    preview: z.string().optional(),
    exclude_images: z.array(z.number().int()).optional(),
    gallery_reverse: z.boolean().optional(),
    gallery_swap: z.boolean().optional(),
    meta_span: z.number().int().min(1).optional(),
    copy_align: z.enum(['top', 'center', 'bottom']).optional(),
    copy_image: z.number().optional(),
    copy_image_h: z.number().optional(),
    strip_break: z.boolean().optional(),
    hero_fit: z.boolean().optional(),
    hero_side: z.boolean().optional(),
    hero_side_align: z.enum(['bottom']).optional(),
    villa: z.boolean().optional(),
    impuls: z.boolean().optional(),
    stack_copy_stacked: z.boolean().optional(),
    copy_stacked: z.boolean().optional(),
    stack_copy_style: z.string().optional(),
    stack_copy_swapped: z.boolean().optional(),
    stack_swap_columns: z.boolean().optional(),
    band_narrow_first: z.boolean().optional(),
    band_reverse: z.boolean().optional(),
    band_hero_first: z.boolean().optional(),
    band_swap_first_two: z.boolean().optional(),
    hero_crop: z.number().optional(),
    dim_crops: z.record(z.string(), z.number()).optional(),
    dim_layout: z.enum(['kompakt', 'stack', 'reihen', 'band', 'heroleft', 'threecol', 'underhero', 'mosaic4', 'portraitgrid', 'duo', 'duorow', 'brow', 'duo-side', 'quell', 'browstack', 'browstack-l', 'brow2', 'himmelB', 'quad', 'lotA', 'impulsB', 'k3', 'stack4']).optional(),
    layout_mode: z.enum(['kompakt', 'stack', 'reihen', 'band', 'heroleft', 'threecol', 'underhero', 'mosaic4', 'portraitgrid', 'duo', 'duorow', 'brow', 'duo-side', 'quell', 'browstack', 'browstack-l', 'brow2', 'himmelB', 'quad', 'lotA', 'impulsB', 'k3', 'stack4']).optional(),
    mosaic_meta_share: z.number().min(0.2).max(0.6).optional(),
    gallery_max_height: z.number().optional(),
    gallery_main_position: z.enum(['top', 'center', 'bottom']).optional(),
    lightbox_max: z.boolean().optional(),
    dim: z.boolean().optional(),
    variant_of: z.string().optional(),
    canonical: z.enum(['K1', 'K2', 'K3', 'S']).optional(),
    compose: z.array(z.string()).optional(),
    hidden: z.boolean().optional(),
    optimization: z.object({
      status: z.literal('optimized'),
      viewport: z.array(z.number()).min(2),
      candidates: z.array(z.object({
        id: z.string(),
        pattern: z.string(),
        fill: z.number().min(0).max(1),
        heroShare: z.number().optional(),
        chosen: z.boolean().optional(),
        note: z.string().optional(),
      })).min(3),
      search: z.object({
        grid: z.string(),
        evaluated: z.number().int().min(1),
        exhausted: z.boolean(),
        stopReason: z.string().optional(),
        note: z.string().optional(),
      }),
    }).optional(),
    format: z.string().optional(),
    technik: z.string().optional(),
    fotograf: z.string().optional(),
    tags: z.object({
      kategorie: z.array(z.string()),
      kontext: z.array(z.string()),
      gebaeudetyp: z.array(z.string()),
      material: z.array(z.string()),
    }),
  }),
});

const projektstudien = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projektstudien' }),
  schema: z.object({
    title: z.string(),
    location: z.string().optional(),
    year: z.string().optional(),
    client: z.string().optional(),
    material: z.string().optional(),
    image_dir: z.string(),
    // Optionales Karten-Preview-Bild (bewusst gewaehlter Crop), Pfad relativ zu
    // /src/assets, z.B. "projektstudien/balla-balla/preview.jpg".
    preview: z.string().optional(),
    images: z.array(z.string()).optional(),
  }),
});

export const collections = { works, projektstudien };
