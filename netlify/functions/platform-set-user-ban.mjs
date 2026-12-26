import handler from '../../api/platform-set-user-ban.js'
import { adapt } from '../lib/adapt.mjs'

export default adapt(handler)
export const config = { path: '/api/platform-set-user-ban' }
