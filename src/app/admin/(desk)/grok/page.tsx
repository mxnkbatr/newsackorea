import { requireStaff } from '@/lib/staff'
import { Paste } from './Paste'

export default async function Grok() {
  await requireStaff()
  return <Paste />
}
