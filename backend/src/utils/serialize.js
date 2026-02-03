export function toClientId(doc) {
  const obj = doc.toObject ? doc.toObject({ virtuals: false }) : doc;
  if (obj && obj._id) {
    obj.id = String(obj._id);
    delete obj._id;
  }
  delete obj.__v;
  return obj;
}
