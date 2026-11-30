import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export function AttendanceChart({ present, expected }: { present: number; expected: number }) {
  const notPresent = Math.max(0, expected - present)
  const rows = [
    { status: 'Present', students: present },
    { status: 'Not present', students: notPresent },
  ]
  return (
    <div
      className="phase-chart"
      role="img"
      aria-label={`Attendance snapshot: ${present} present, ${notPresent} not present.`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="status" tickLine={false} axisLine={false} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={34} />
          <Tooltip />
          <Bar dataKey="students" fill="#5b9b70" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export default AttendanceChart
