import { Schema, type Connection, type HydratedDocument, type Model, type Types } from "mongoose";

export interface ServiceEntity {
  owner: Types.ObjectId;
  name: string;
  nameKey: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

export type ServiceDocument = HydratedDocument<ServiceEntity>;
export type ServiceModel = Model<ServiceEntity>;

const serviceSchema = new Schema<ServiceEntity>(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 80 },
    nameKey: { type: String, required: true, trim: true, lowercase: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true, strict: true, collection: "services" },
);

serviceSchema.index({ owner: 1, nameKey: 1 }, { unique: true });
serviceSchema.index({ owner: 1, createdAt: -1 });

export function getServiceModel(connection: Connection): ServiceModel {
  return connection.modelNames().includes("Service")
    ? connection.model<ServiceEntity>("Service")
    : connection.model<ServiceEntity>("Service", serviceSchema);
}
