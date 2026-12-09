'use client';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useT } from '@/lib/i18n';

const schema = z.object({ name: z.string().trim().min(1, 'Required').max(20), code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{0,8}$/, 'Letters/numbers only') });
type F = z.infer<typeof schema>;

export default function Home() {
  const t = useT(); const router = useRouter();
  const { register, handleSubmit, getValues, trigger, formState: { errors } } = useForm<F>({ resolver: zodResolver(schema), defaultValues: { name: '', code: '' } });
  const go = (code: string) => { localStorage.setItem('pr_name', getValues('name').trim()); router.push(`/room/${code}`); };
  const rand = () => Math.random().toString(36).slice(2, 7).toUpperCase();
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-4 py-16 text-center">
      <h1 className="text-4xl font-extrabold">{t('title')}</h1>
      <p className="text-white/60">{t('tagline')}</p>
      <form className="flex flex-col gap-3 text-start" onSubmit={handleSubmit((v) => go(v.code || rand()))}>
        <input className="input" placeholder={t('name')} {...register('name')} />
        {errors.name && <small className="text-red-400">{errors.name.message}</small>}
        <input className="input uppercase" placeholder={t('code')} {...register('code')} />
        {errors.code && <small className="text-red-400">{errors.code.message}</small>}
        <div className="flex gap-2">
          <button type="button" className="btn flex-1 bg-brand" onClick={async () => { if (await trigger('name')) go(rand()); }}>{t('create')}</button>
          <button type="submit" className="btn flex-1">{t('join')}</button>
        </div>
      </form>
    </main>
  );
}
