const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://eastport_admin:EastPort2026SecureDbKericho@localhost:5432/eastport_college_db'
});

async function main() {
  try {
    const res = await pool.query("SELECT value FROM app_data_stores WHERE key = 'website_cms'");
    if (res.rows.length > 0) {
      const v = res.rows[0].value;
      v.homeHeroBg = '/photos/home-hero-welcome.jpg';
      v.aboutHeroBg = '/photos/page-banner-about.jpg';
      v.admissionsHeroBg = '/photos/page-banner-admissions.jpg';
      v.feesHeroBg = '/photos/page-banner-fees.jpg';
      v.contactHeroBg = '/photos/page-banner-contact.jpg';
      v.blogHeroBg = '/photos/banner-newsletter-gazette.jpg';
      v.facilityHealthBg = '/photos/facility-health-sciences.jpg';
      v.facilityIctBg = '/photos/facility-ict-lab.jpg';
      v.facilityHospitalityBg = '/photos/facility-hospitality.jpg';
      v.intakeBadgeText = 'NOW ENROLLING: JANUARY 2027 INTAKE';
      if (Array.isArray(v.googleReviews)) {
        v.googleReviews = v.googleReviews.map(r => ({
          ...r,
          authorPhotoUrl: (r.authorPhotoUrl && r.authorPhotoUrl.includes('unsplash.com')) ? '' : (r.authorPhotoUrl || '')
        }));
      }

      await pool.query(
        "UPDATE app_data_stores SET value = $1, updated_at = NOW() WHERE key = 'website_cms'",
        [v]
      );
      console.log('✅ Successfully updated website_cms in PostgreSQL database.');
    } else {
      console.log('ℹ️ No website_cms row in database to update.');
    }
  } catch (err) {
    console.error('❌ Error updating website_cms in database:', err);
  } finally {
    await pool.end();
  }
}

main();
