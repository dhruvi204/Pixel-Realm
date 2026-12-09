import Room from '@/components/Room';
export default function Page({ params, searchParams }: { params: { code: string }; searchParams: { j?: string } }) {
  return <Room code={params.code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)} join={searchParams.j === '1'} />;
}
