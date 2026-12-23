
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import clientPromise from "@/lib/mongodb";

const allowedRoles: Record<string, string> = {
  Student: "student",
  Mentor: "mentor",
  "Industry Expert": "industry_expert",
  College: "college",
};

export async function POST(request: Request) {
  try {
    const {
      fullName,
      email,
      phone,
      institution,
      password,
      role,
    } = await request.json();

    if (
      typeof fullName !== "string" ||
      typeof email !== "string" ||
      typeof phone !== "string" ||
      typeof institution !== "string" ||
      typeof password !== "string" ||
      typeof role !== "string"
    ) {
      return NextResponse.json(
        { success: false, message: "Please complete all fields." },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedName = fullName.trim();
    const normalizedPhone = phone.trim();
    const normalizedInstitution = institution.trim();
    const accountRole = allowedRoles[role];

    if (
      !normalizedName ||
      !normalizedEmail ||
      !normalizedPhone ||
      !normalizedInstitution ||
      !accountRole ||
      password.length < 8 ||
      password.length > 128
    ) {
      return NextResponse.json(
        { success: false, message: "Please check your details and password." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("sead");
    const users = db.collection("users");

    const existingUser = await users.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return NextResponse.json(
        { success: false, message: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await users.insertOne({
      fullName: normalizedName,
      email: normalizedEmail,
      phone: normalizedPhone,
      institution: normalizedInstitution,
      role: accountRole,
      passwordHash,
      isActive: true,
      createdAt: new Date(),
    });

    return NextResponse.json(
      {
        success: true,
        message: "Your SEAD account has been created successfully.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Registration API error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to create your account." },
      { status: 500 }
    );
  }
}
