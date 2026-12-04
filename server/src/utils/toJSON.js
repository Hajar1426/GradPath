// Mongoose plugin: send `id` instead of `_id` and hide `__v`,
// so the front end keeps using `item.id` exactly like the demo data.
export function toJSONPlugin(schema) {
    schema.set('toJSON', {
        virtuals: true,
        versionKey: false,
        transform: (_doc, ret) => {
            ret.id = String(ret._id);
            delete ret._id;
            return ret;
        },
    });
}
