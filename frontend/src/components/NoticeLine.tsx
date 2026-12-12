export type Notice = { text: string; good: boolean } | null;

export default function NoticeLine({ notice }: { notice: Notice }) {
  if (!notice) return null;
  return (
    <p role="status" style={{ color: notice.good ? '#237a35' : '#c92a2a', marginBottom: 10 }}>
      {notice.text}
    </p>
  );
}