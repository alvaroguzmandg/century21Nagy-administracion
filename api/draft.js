import * as blob from '@vercel/blob';
import {createDraftStore} from '../server/draft.js';
import {createDraftHandler} from '../server/draft-handler.js';
export default createDraftHandler(createDraftStore(blob));
