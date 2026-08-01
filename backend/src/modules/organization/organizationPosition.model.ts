import mongoose, { Schema, Document } from "mongoose";

export interface IOrganizationPosition extends Document {
  organizationId: mongoose.Types.ObjectId;
  name: string;
  catalogPositionId: mongoose.Types.ObjectId;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const OrganizationPositionSchema = new Schema<IOrganizationPosition>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    catalogPositionId: {
      type: Schema.Types.ObjectId,
      ref: "Position",
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Compound index to prevent duplicate position names within the same organization
OrganizationPositionSchema.index({ organizationId: 1, name: 1 }, { unique: true });

export const OrganizationPosition = mongoose.model<IOrganizationPosition>(
  "OrganizationPosition",
  OrganizationPositionSchema
);
