// Reset 90 — Supabase project details. Same project as Project Rebirth, so gym and protein tick themselves.
// No login: these values are public, and the database only lets them touch userId's Reset 90 rows and photos (see supabase/schema.sql).
// Never put the service_role / secret key here.
window.REBIRTH_CONFIG = {
  supabaseUrl: "https://sihzmxkdytbdopixuxwi.supabase.co",
  supabaseKey: "sb_publishable_OJBaB1KARpIU2akf4QZuDA_8I3QcdRm",
  userId: "7e0db1ec-dca7-4906-b869-dd2f128d72b1", // your account; the app runs without a login and only touches this user's rows
  vapidPublicKey: "BMuur5Yb2ugGr6FaMcRyVNXsKEGnZwahR8oGdSCSn1ce-KOhSH959sXRig_Xlzw5h3cEcCu7qB76zX5ub6EFbTs", // public half of the reminder keys
  rebirthUrl: "" // optional: your Rebirth Vercel URL, shows an "Open Rebirth" button
};
