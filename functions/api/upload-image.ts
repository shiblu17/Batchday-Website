// Cloudflare Pages Function: Server-side ImgBB upload proxy
// Keeps IMGBB_API_KEY strictly server-side out of the browser bundle.

interface Env {
  IMGBB_API_KEY?: string;
}

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const apiKey = context.env.IMGBB_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({
        success: false,
        error: { message: "Image upload service is not configured on the server." },
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  try {
    const incomingForm = await context.request.formData();
    const image = incomingForm.get("image");
    if (!image) {
      return new Response(
        JSON.stringify({
          success: false,
          error: { message: "Missing image file." },
        }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const upstreamForm = new FormData();
    upstreamForm.append("image", image);

    const res = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      body: upstreamForm,
    });

    const data = await res.text();
    return new Response(data, {
      status: res.status,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        success: false,
        error: {
          message: err instanceof Error ? err.message : "Failed to upload image.",
        },
      }),
      { status: 502, headers: { "Content-Type": "application/json" } }
    );
  }
};
