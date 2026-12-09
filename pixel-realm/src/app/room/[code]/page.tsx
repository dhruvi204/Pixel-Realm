import Room from '@/components/Room';
export default function Page({ params }: { params: { code: string } }) {
  return <Room code={params.code.toUpperCase().slice(0, 8)} />;
}
