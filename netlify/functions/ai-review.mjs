import handler from '../../api/ai-review.js'
import { adapt } from '../lib/adapt.mjs'

export default adapt(handler)
export const config = { path: '/api/ai-review' }
