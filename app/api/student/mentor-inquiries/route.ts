import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { getAuthenticatedStudent } from "@/lib/student-auth";

export async function GET() {
  try {
    const auth = await getAuthenticatedStudent();
    if (auth.status === "unauthenticated") {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      );
    }
    if (auth.status === "forbidden") {
      return NextResponse.json(
        { success: false, message: "Student access required." },
        { status: 403 }
      );
    }

    const client = await clientPromise;
    const db = client.db("sead");

    const inquiries = await db
      .collection("mentor_inquiries")
      .find({
        studentId: { $in: [new ObjectId(auth.student.id), auth.student.id] },
      })
      .sort({ createdAt: -1 })
      .limit(20)
      .toArray();

    return NextResponse.json({
      success: true,
      inquiries: inquiries.map((doc) => ({
        id: doc._id.toString(),
        topic: typeof doc.topic === "string" ? doc.topic : "",
        domain: typeof doc.domain === "string" ? doc.domain : "",
        message: typeof doc.message === "string" ? doc.message : "",
        status: typeof doc.status === "string" ? doc.status : "open",
        createdAt:
          doc.createdAt instanceof Date
            ? doc.createdAt.toISOString()
            : null,
      })),
    });
  } catch (error) {
    console.error("GET mentor-inquiries error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load mentor inquiries." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await getAuthenticatedStudent();
    if (auth.status === "unauthenticated") {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      );
    }
    if (auth.status === "forbidden") {
      return NextResponse.json(
        { success: false, message: "Student access required." },
        { status: 403 }
      );
    }

    const body = (await request.json()) as {
      topic?: unknown;
      domain?: unknown;
      message?: unknown;
    };

    const topic = typeof body.topic === "string" ? body.topic.trim() : "";
    const domain = typeof body.domain === "string" ? body.domain.trim() : "";
    const message =
      typeof body.message === "string" ? body.message.trim() : "";

    if (!topic || topic.length < 3 || topic.length > 150) {
      return NextResponse.json(
        {
          success: false,
          message: "Please enter a concise guidance topic (3–150 characters).",
        },
        { status: 400 }
      );
    }

    if (!message || message.length < 10 || message.length > 1000) {
      return NextResponse.json(
        {
          success: false,
          message: "Please describe your question (10–1000 characters).",
        },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("sead");
    const now = new Date();

    const insertRes = await db.collection("mentor_inquiries").insertOne({
      studentId: new ObjectId(auth.student.id),
      studentName: auth.student.fullName,
      topic,
      domain: domain || "General Research",
      message,
      status: "open",
      createdAt: now,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Guidance request submitted to SEAD mentor coordinators.",
        inquiry: {
          id: insertRes.insertedId.toString(),
          topic,
          domain: domain || "General Research",
          message,
          status: "open",
          createdAt: now.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST mentor-inquiries error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to send guidance request." },
      { status: 500 }
    );
  }
}
