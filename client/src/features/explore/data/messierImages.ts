/**
 * Ảnh 110 vật thể Messier (client/public/sky/messier/m{n}.webp → CDN). Tất cả là giấy phép tự do
 * (public domain, CC0, CC BY, CC BY-SA) — phải hiện tác giả + giấy phép + link nguồn khi hiển thị ảnh.
 * Nguồn: ảnh đại diện bài Wikipedia của từng vật thể (Wikimedia Commons); M66 từ ESA/Hubble (heic1006a).
 */
export type MessierImageCredit = { m: number; credit: string; license: string; sourceUrl: string }

export const MESSIER_IMAGE_CREDITS: readonly MessierImageCredit[] = [
  {
    m: 1,
    credit: "NASA, ESA, J. Hester and A. Loll (Arizona State University)",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Crab_Nebula.jpg"
  },
  {
    m: 2,
    credit: "ESA/Hubble & NASA, G. Piotto et al.",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier2_-_HST_-_Potw1913a.jpg"
  },
  {
    m: 3,
    credit: "NASA, ESA, and A. Sarajedini (Florida Atlantic University); Processing: Gladys Kober (NASA/Catholic University of America)",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:NASA%E2%80%99s_Hubble_Spots_Star-Spangled_Cosmic_Scene_(M3).jpg"
  },
  {
    m: 4,
    credit: "ESO Imaging Survey",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Globular_star_cluster_Messier_4.jpg"
  },
  {
    m: 5,
    credit: "Chuck Ayoub",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M5-Messier-5.png"
  },
  {
    m: 6,
    credit: "Giuseppe Donatiello from Oria (Brindisi), Italy",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_6_-_The_Butterfly_Cluster.jpg"
  },
  {
    m: 7,
    credit: "ESO",
    license: "CC BY 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:The_star_cluster_Messier_7.jpg"
  },
  {
    m: 8,
    credit: "ESO/VPHAS+ team",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:VST_images_the_Lagoon_Nebula.jpg"
  },
  {
    m: 9,
    credit: "NASA & ESA",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Globular_cluster_Messier_9_(captured_by_the_Hubble_Space_Telescope).tif"
  },
  {
    m: 10,
    credit: "Manfred Höcherl",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M10_H%C3%B6cherl.jpg"
  },
  {
    m: 11,
    credit: "ESO",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Eso1430a.jpg"
  },
  {
    m: 12,
    credit: "Adam Block",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M12_Adam_Block.jpg"
  },
  {
    m: 13,
    credit: "Chuck Ayoub",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M13-Globular-Cluster.png"
  },
  {
    m: 14,
    credit: "NOIRLAB / NSF / AURA",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_14.jpg"
  },
  {
    m: 15,
    credit: "Ngc1535",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M15_Globular_Cluster_from_the_Mount_Lemmon_SkyCenter_Schulman_Telescope_courtesy_Adam_Block.jpg"
  },
  {
    m: 16,
    credit: "ESO",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Eagle_Nebula_from_ESO.jpg"
  },
  {
    m: 17,
    credit: "ESO/INAF-VST/OmegaCAM. Acknowledgement: OmegaCen/Astro-WISE/Kapteyn Institute",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:VST_image_of_the_spectacular_star-forming_region_Messier_17_(Omega_Nebula).jpg"
  },
  {
    m: 18,
    credit: "Fabian Rodriguez Frustaglia",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_18.jpg"
  },
  {
    m: 19,
    credit: "Chuck Ayoub",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M19-Cluster.png"
  },
  {
    m: 20,
    credit: "RubinObs/NOIRLab/SLAC/NSF/DOE/AURA",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Trifid_Nebula_(noirlab2521ah).jpg"
  },
  {
    m: 21,
    credit: "RubinObs/NOIRLab/SLAC/NSF/DOE/AURA",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Trifid_and_Lagoon_Nebulae_Excerpt-_Messier_21_(noirlab2521ag).jpg"
  },
  {
    m: 22,
    credit: "ESA/Hubble & NASA",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:The_crammed_centre_of_Messier_22.jpg"
  },
  {
    m: 23,
    credit: "Chuck Ayoub",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M23_Open_Star_Cluster.png"
  },
  {
    m: 24,
    credit: "Roberto Colombari",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_24_Colombari_crop_invert.jpg"
  },
  {
    m: 25,
    credit: "Starhopper",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M025.jpg"
  },
  {
    m: 26,
    credit: "Chuck Ayoub",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_26_Cluster.png"
  },
  {
    m: 27,
    credit: "REU program/NOIRLab/NSF/AURA",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M27_-_Noao-m27.jpg"
  },
  {
    m: 28,
    credit: "Credits: NASA, ESA, STScI, R. Buonanno (Universita di Roma Tor Vergata), K. Gebhardt (University of Texas at Austin), J. Grindlay (Harvard University), and…",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M28_-_HST-U-V-IR.jpg"
  },
  {
    m: 29,
    credit: "Veryoldphotons",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_29.jpg"
  },
  {
    m: 30,
    credit: "ESA/Hubble & NASA, M. Libralato, G. Piotto, A. Sarajedini",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Lessons_from_a_stellar_instructor_(potm2610a).jpg"
  },
  {
    m: 31,
    credit: "Lviatour",
    license: "CC BY-SA 2.5",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M31-Andromede-16-09-2023-Hamois.jpg"
  },
  {
    m: 32,
    credit: "Fabrizio Francione",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M32_Francione_inverted.jpg"
  },
  {
    m: 33,
    credit: "ESO",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:VST_snaps_a_very_detailed_view_of_the_Triangulum_Galaxy.jpg"
  },
  {
    m: 34,
    credit: "Jim Mazur",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M34_Mazur.jpg"
  },
  {
    m: 35,
    credit: "Chuck Ayoub",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M35_and_NGC_2158.png"
  },
  {
    m: 36,
    credit: "Chuck Ayoub",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M36-pinwheel-cluster.png"
  },
  {
    m: 37,
    credit: "Chuck Ayoub",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M37_Star_Cluster.png"
  },
  {
    m: 38,
    credit: "gjdonatiello",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:IC_410_-_IC_417_-_NGC_1912_in_Auriga.jpg"
  },
  {
    m: 39,
    credit: "Chuck Ayoub",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M39-Star-Cluster.png"
  },
  {
    m: 40,
    credit: "NOIRLab/NSF/AURA",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M40_(Winnecke_4)_(noao-m40).jpg"
  },
  {
    m: 41,
    credit: "Chuck Ayoub",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M41-Open-Cluster-of-Stars.png"
  },
  {
    m: 42,
    credit: "NASA, ESA, M. Robberto (Space Telescope Science Institute/ESA) and the Hubble Space Telescope Orion Treasury Project Team",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Orion_Nebula_-_Hubble_2006_mosaic_18000.jpg"
  },
  {
    m: 43,
    credit: "NASA, ESA, M. Robberto (Space Telescope Science Institute/ESA) and the Hubble Space Telescope Orion Treasury Project Team",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M43_HST.jpg"
  },
  {
    m: 44,
    credit: "Chuck Ayoub",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M44-Star-Cluster.png"
  },
  {
    m: 45,
    credit: "Yaumgui24",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:The_Pleiades_Epsilon-180ED_extender_1.5x_ASI2600MC_Pro.png"
  },
  {
    m: 46,
    credit: "Chuck Ayoub",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M46-star-cluster.png"
  },
  {
    m: 47,
    credit: "Chuck Ayoub",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M47-Star-Cluster.png"
  },
  {
    m: 48,
    credit: "Jim Mazur",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M48_Mazur.jpg"
  },
  {
    m: 49,
    credit: "RubinObs/NOIRLab/SLAC/NSF/DOE/AURA",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_49-Rubin_Observatory.png"
  },
  {
    m: 50,
    credit: "Chuck Ayoub",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M50_Open_Star_Cluster.png"
  },
  {
    m: 51,
    credit: "NASA and European Space Agency",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier51_sRGB.jpg"
  },
  {
    m: 52,
    credit: "Wikimedia Commons",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M52atlas.jpg"
  },
  {
    m: 53,
    credit: "Sloan Digital Sky Survey",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier53_-_SDSS_DR14_(panorama).jpg"
  },
  {
    m: 54,
    credit: "ESA/Hubble & NASA",
    license: "CC BY 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_54_HST.jpg"
  },
  {
    m: 55,
    credit: "ESO/J. Emerson/VISTA",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_55_VISTA.jpg"
  },
  {
    m: 56,
    credit: "NASA, STScI, WikiSky",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_56_Hubble_WikiSky.jpg"
  },
  {
    m: 57,
    credit: "ESA/Webb, NASA, CSA, M. Barlow, N. Cox, R. Wesson",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Webb_captures_detailed_beauty_of_Ring_Nebula_(NIRCam_image)_(weic2320b).jpg"
  },
  {
    m: 58,
    credit: "Credit Line and Copyright Adam Block/Mount Lemmon SkyCenter/University of Arizona",
    license: "CC BY-SA 3.0 us",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M58s_(visible).jpg"
  },
  {
    m: 59,
    credit: "ESA/Hubble & NASA, L. Ho et al.",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier59_-_HST_-_Potw1921a.jpg"
  },
  {
    m: 60,
    credit: "NASA, ESA",
    license: "CC BY 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Arp116_Hubble.jpg"
  },
  {
    m: 61,
    credit: "ESA/Hubble & NASA Acknowledgement: Det58",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:A_hungry_starburst_galaxy.jpg"
  },
  {
    m: 62,
    credit: "ESA/Hubble & NASA, S. Anderson et al.",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier62_-_HST_-_Potw1915a.jpg"
  },
  {
    m: 63,
    credit: "NASA/ESA - The Hubble Legacy Archive (HLA): Space Telescope Science Institute (STScI), the Space Telescope European Coordinating Facility (ST-ECF), and the…",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M63_(NGC_5055).jpg"
  },
  {
    m: 64,
    credit: "Judy Schmidt from USA",
    license: "CC BY 2.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:NGC_4826_-_HST.png"
  },
  {
    m: 65,
    credit: "ESA/Hubble & NASA",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_65_through_the_years.jpg"
  },
  {
    m: 66,
    credit: "NASA, ESA and the Hubble Heritage (STScI/AURA)-ESA/Hubble Collaboration. Acknowledgement: Davide De Martin and Robert Gendler",
    license: "CC BY 4.0",
    sourceUrl: "https://esahubble.org/images/heic1006a/"
  },
  {
    m: 67,
    credit: "Chuck Ayoub",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M67-Star-Cluster.png"
  },
  {
    m: 68,
    credit: "NASA, STScI, WikiSky",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_68_Hubble_WikiSky.jpg"
  },
  {
    m: 69,
    credit: "ESA/Hubble & NASA",
    license: "CC BY 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Cosmic_riches.jpg"
  },
  {
    m: 70,
    credit: "ESA/Hubble & NASA",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier70-HST-Potw1215a.jpg"
  },
  {
    m: 71,
    credit: "ESA/Hubble and NASA",
    license: "CC BY 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_71,_an_Unusual_Globular_Cluster.jpg"
  },
  {
    m: 72,
    credit: "NASA, STScI, WikiSky",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M72_Hubble_WikiSky.jpg"
  },
  {
    m: 73,
    credit: "Digitized Sky Survey 2",
    license: "CC BY-SA 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_73_wikisky.jpg"
  },
  {
    m: 74,
    credit: "Image: NASA, ESA, CSA, STScI, Janice Lee (STScI), Thomas Williams (Oxford), PHANGS Team",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Webb_and_Hubble%E2%80%99s_Views_of_Spiral_Galaxy_NGC_628_(2024-105).png"
  },
  {
    m: 75,
    credit: "ESA/Hubble & NASA, F. Ferraro et al.",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Crowded_cluster_Messier_75.jpg"
  },
  {
    m: 76,
    credit: "Göran Nilsson, Wim van Berlo & The Liverpool Telescope",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Little_Dumbbell_Nebula_M76_by_Goran_Nilsson,_Wim_van_Berlo_%26_Liverpool_Telescope.jpg"
  },
  {
    m: 77,
    credit: "NASA, ESA & A. van der Hoeven",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_77_spiral_galaxy_by_HST.jpg"
  },
  {
    m: 78,
    credit: "ESO/Igor Chekalin",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_78.jpg"
  },
  {
    m: 79,
    credit: "NASA and ESA Acknowledgement: S. Djorgovski (Caltech) and F. Ferraro (University of Bologna)",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:A_snowstorm_of_stars.jpg"
  },
  {
    m: 80,
    credit: "Chuck Ayoub",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_80_Cluster.png"
  },
  {
    m: 81,
    credit: "NASA, ESA and the Hubble Heritage Team (STScI/AURA)",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_81_HST.jpg"
  },
  {
    m: 82,
    credit: "NASA, ESA, and The Hubble Heritage Team (STScI/AURA)",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M82_HST_ACS_2006-14-a-large_web.jpg"
  },
  {
    m: 83,
    credit: "CTIO/NOIRLab/DOE/NSF/AURA Image processing: T.A. Rector (University of Alaska Anchorage/NSF NOIRLab), D. de Martin (NSF NOIRLab) & M. Zamani (NSF NOIRLab)",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:The_Outskirts_of_the_Southern_Pinwheel_Galaxy_(noirlab2429a).jpg"
  },
  {
    m: 84,
    credit: "ESA/Hubble & NASA",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:A_fascinating_core.jpg"
  },
  {
    m: 85,
    credit: "ESA/Hubble & NASA, R. O'Connell",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier85_-_HST_-_Potw1905a.jpg"
  },
  {
    m: 86,
    credit: "ESA/Hubble & NASA, P. Cote et al.",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Beacon_of_Light_Messier_86.jpg"
  },
  {
    m: 87,
    credit: "NASA, STScI, WikiSky",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_87_Hubble_WikiSky.jpg"
  },
  {
    m: 88,
    credit: "Ngc1535",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M88_2022_revision.jpg"
  },
  {
    m: 89,
    credit: "ESA/Hubble and NASA",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier89_-_HST_-_Potw1902a.tif"
  },
  {
    m: 90,
    credit: "Judy Schmidt from USA",
    license: "CC BY 2.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_90_-_HST.png"
  },
  {
    m: 91,
    credit: "NASA, ESA, and J. Lee (California Institute of Technology)",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M91_wfc3_4_crop_v2_final.jpg"
  },
  {
    m: 92,
    credit: "NASA, STScI, WikiSky",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M92_Hubble_WikiSky.jpg"
  },
  {
    m: 93,
    credit: "Sergio Eguivar",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M93_Eguivar.jpg"
  },
  {
    m: 94,
    credit: "R Jay Gabany (Blackbird Obs.)",
    license: "CC BY-SA 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_94.jpg"
  },
  {
    m: 95,
    credit: "ESO",
    license: "CC BY 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:The_VLT_goes_lion_hunting.jpg"
  },
  {
    m: 96,
    credit: "DESI Legacy Imaging Surveys/LBNL/DOE & KPNO/CTIO/NOIRLab/NSF/AURA Image processing: M. Rodriguez (Gemini Observatory/NSF NOIRLab), J. Miller (Gemini…",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_96_as_Seen_with_DESI_Legacy_Survey_(noirlab2620a).jpg"
  },
  {
    m: 97,
    credit: "NOIRLab / NSF / AURA",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Noao-m97.tif"
  },
  {
    m: 98,
    credit: "ESO Acknowledgements: Flickr user jbarring",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_98.jpg"
  },
  {
    m: 99,
    credit: "Credit Line and Copyright Adam Block/Mount Lemmon SkyCenter/University of Arizona",
    license: "CC BY-SA 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M99s_crop.jpg"
  },
  {
    m: 100,
    credit: "ESO",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_100_%E2%80%94_Grand_Design_Splendour.jpg"
  },
  {
    m: 101,
    credit: "Image: European Space Agency & NASA Acknowledgements: Project Investigators for the original Hubble data: K.D. Kuntz (GSFC), F. Bresolin (University of…",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M101_hires_STScI-PRC2006-10a.jpg"
  },
  {
    m: 102,
    credit: "Sboone61",
    license: "CC0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M102_PS.jpg"
  },
  {
    m: 103,
    credit: "Jim Mazur",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M103_Mazur.jpg"
  },
  {
    m: 104,
    credit: "ESA/Hubble & NASA, K. Noll",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Sombrero_Galaxy_(heic2506a).jpg"
  },
  {
    m: 105,
    credit: "ESA/Hubble & NASA, C. Sarazin et al.",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier105_-_HST_-_Potw1901a.jpg"
  },
  {
    m: 106,
    credit: "NASA, ESA, the Hubble Heritage Team (STScI/AURA), and R. Gendler (for the Hubble Heritage Team). Acknowledgment: J. GaBany",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_106_visible_and_infrared_composite.jpg"
  },
  {
    m: 107,
    credit: "NASA, STScI, WikiSky",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier_107_Hubble_WikiSky.jpg"
  },
  {
    m: 108,
    credit: "Sloan Digital Sky Survey",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier108_-_SDSS_DR_14_(panorama).jpg"
  },
  {
    m: 109,
    credit: "KPNO/NOIRLab/NSF/AURA/George Hatfield and Flynn Haase",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M109_(noao-m109hatfield).jpg"
  },
  {
    m: 110,
    credit: "KPNO/NOIRLab/NSF/AURA/Adam Block",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:NGC_205_(M110)_(noao-n205block).jpg"
  }
]
