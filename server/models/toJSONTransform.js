export function toJSONTransform(doc, ret) {
  if (ret._id) {
    ret.id = ret._id.toString();
    delete ret._id;
  }
  delete ret.__v;
  delete ret.passwordHash;
  if (
    ret.author &&
    typeof ret.author === "object" &&
    ret.author._bsontype !== "ObjectId" &&
    ret.author._id
  ) {
    ret.author.id = ret.author._id.toString();
    delete ret.author._id;
    delete ret.author.__v;
  }
  if (
    ret.owner &&
    typeof ret.owner === "object" &&
    ret.owner._bsontype !== "ObjectId" &&
    ret.owner._id
  ) {
    ret.owner.id = ret.owner._id.toString();
    delete ret.owner._id;
    delete ret.owner.__v;
    delete ret.owner.passwordHash;
  }
  return ret;
}
