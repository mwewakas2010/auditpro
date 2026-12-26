import handler from '../../api/platform-invite-user.js'
import { adapt } from '../lib/adapt.mjs'

export default adapt(handler)
export const config = { path: '/api/platform-invite-user' }
