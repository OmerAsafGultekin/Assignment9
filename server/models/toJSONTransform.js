export function toJSONTransform(doc, ret) {
  if (ret._id) {
    ret.id = ret._id.toString();
    delete ret._id;
  }
  delete ret.__v;
  if (ret.author && typeof ret.author === "object" && ret.author._id) {
    ret.author.id = ret.author._id.toString();
    delete ret.author._id;
    delete ret.author.__v;
  }
  return ret;
}
