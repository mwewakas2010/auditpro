import handler from '../../api/ai-assist.js'
import { adapt } from '../lib/adapt.mjs'

export default adapt(handler)
export const config = { path: '/api/ai-assist' }
