import mongoose from 'mongoose';
import { toJSONPlugin } from '../utils/toJSON.js';
import { AUTHORIZATION_STATUS } from '../constants/statusValues.js';
import { COURSE_CODE_PATTERN, TERM_PATTERN } from '../constants/offerings.js';

// A student's request to be authorized for a course (for example a full section or a course from another area).
// Same fields as src/data/courseAuthorizations.js. Approving it does NOT register the student:
// they still register in the university portal.
// Member 3 creates requests; Member 4 adds the decision (status, note, decidedAt, decidedBy).
const courseAuthorizationSchema = new mongoose.Schema(
    {
        studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        courseCode: { type: String, required: true, trim: true, match: [COURSE_CODE_PATTERN, 'Course code should look like ICS 553'] },
        term: { type: String, required: true, trim: true, match: [TERM_PATTERN, 'Term should be 3 digits, like 261'] },
        reason: { type: String, required: true, trim: true, minlength: 10, maxlength: 500 },
        status: { type: String, enum: Object.values(AUTHORIZATION_STATUS), default: AUTHORIZATION_STATUS.PENDING },
        note: { type: String, trim: true, default: '', maxlength: 500 }, // the coordinator's decision note
        decidedAt: { type: Date, default: null },
        decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    },
    // requestedAt instead of createdAt, to match the front-end field name
    { timestamps: { createdAt: 'requestedAt', updatedAt: true } },
);

// A student can have only ONE pending request for the same course and term (a second one gets 409).
courseAuthorizationSchema.index(
    { studentId: 1, courseCode: 1, term: 1 },
    { unique: true, partialFilterExpression: { status: AUTHORIZATION_STATUS.PENDING } },
);
// The coordinator lists requests by status, newest first.
courseAuthorizationSchema.index({ status: 1, requestedAt: -1 });
courseAuthorizationSchema.plugin(toJSONPlugin);

export const CourseAuthorization = mongoose.model('CourseAuthorization', courseAuthorizationSchema);