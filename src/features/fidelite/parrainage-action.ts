'use server';
import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { rattacherParrain } from './parrainage';

export async function enregistrerParrain(_: boolean | null, form: FormData) {
  const session = await auth.api.getSession({ headers: await headers() });
  const code = form.get('code');
  if (!session || typeof code !== 'string' || !code.trim() || code.length > 100) return false;
  try {
    const ok = await prisma.$transaction(
      (tx) => rattacherParrain(tx, session.user.id, code.trim()),
      { isolationLevel: 'Serializable' },
    );
    if (ok) revalidatePath('/[locale]/compte/fidelite', 'page');
    return ok;
  } catch {
    return false;
  }
}
