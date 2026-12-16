import * as blob from '@vercel/blob';
import {createArchive} from '../server/archive.js';
import {createHandler} from '../server/handler.js';
export default createHandler(createArchive(blob));
