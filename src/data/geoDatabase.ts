export interface CityLocation {
  id: string;
  name: string;
  nameEn: string;
  country: string;
  countryEn: string;
  continent: string;
  continentEn: string;
  governorate: string; // المحافظة أو المنطقة الإدارية
  governorateEn: string;
  admin2?: string; // القضاء أو المنطقة الإدارية الثانوية
  admin2En?: string;
  countryCode?: string; // ISO-3166 alpha-2 (e.g. IQ, SA, EG, JO, GB, CA)
  tzIana?: string; // IANA timezone (e.g. Asia/Baghdad, Europe/London)
  lat: number;
  lng: number;
  timezone: number; // UTC offset in hours
  defaultMethod?:
    | 'IraqSunni'
    | 'Jordan'
    | 'UmmAlQura'
    | 'Egypt'
    | 'MWL'
    | 'Karachi'
    | 'ISNA'
    | 'Kuwait'
    | 'Turkey'
    | 'Dubai'
    | 'Qatar'
    | 'Singapore';
  selectionMethod?: 'gps' | 'manual';
  nearestCityName?: string;
  nearestCityNameEn?: string;
  nearestDistanceKm?: number;
}

export interface RegionGroup {
  id: string;
  name: string;
  nameEn: string;
  cities: CityLocation[];
}

export interface CountryGroup {
  id: string;
  name: string;
  nameEn: string;
  continent: string;
  governorates: RegionGroup[];
}

export interface ContinentGroup {
  id: string;
  name: string;
  nameEn: string;
  countries: CountryGroup[];
}

/**
 * Comprehensive Geographical Database for "الروح"
 * Covers Iraq in full detail (all 18 governorates + all districts & towns),
 * the entire Arab world (all 22 countries with regions & cities),
 * and major international hubs across all continents.
 */
export const CONTINENTS_DATA: ContinentGroup[] = [
  // 1. قارة آسيا
  {
    id: 'asia',
    name: 'آسيا',
    nameEn: 'Asia',
    countries: [
      // العراق (تغطية كاملة لجميع المحافظات الـ 18 والأقضية)
      {
        id: 'iq',
        name: 'العراق',
        nameEn: 'Iraq',
        continent: 'asia',
        governorates: [
          {
            id: 'iq-anbar',
            name: 'الأنبار',
            nameEn: 'Al-Anbar',
            cities: [
              { id: 'iq-ramadi', name: 'الرمادي (المركز)', nameEn: 'Ramadi (Center)', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.4233, lng: 43.2974, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-ramadi-malab', name: 'الرمادي - حي الملعب', nameEn: 'Ramadi - Al-Malab', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.4186, lng: 43.3112, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-ramadi-andalus', name: 'الرمادي - حي الأندلس', nameEn: 'Ramadi - Al-Andalus', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.4282, lng: 43.3045, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-ramadi-tameem', name: 'الرمادي - حي التأميم', nameEn: 'Ramadi - Al-Tameem', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.4115, lng: 43.2685, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-ramadi-warrar', name: 'الرمادي - حي الورار', nameEn: 'Ramadi - Al-Warrar', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.4310, lng: 43.2690, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-ramadi-dubbat', name: 'الرمادي - حي الضباط', nameEn: 'Ramadi - Al-Dubbat', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.4212, lng: 43.3195, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-ramadi-hoz', name: 'الرمادي - حي الحوز', nameEn: 'Ramadi - Al-Hoz', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.4204, lng: 43.2932, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-ramadi-sharika', name: 'الرمادي - حي الشركة', nameEn: 'Ramadi - Al-Sharika', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.4258, lng: 43.2889, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-ramadi-ishreen', name: 'الرمادي - شارع العشرين', nameEn: 'Ramadi - 20th Street', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.4265, lng: 43.2995, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-ramadi-muallimeen', name: 'الرمادي - حي المعلمين', nameEn: 'Ramadi - Al-Muallimeen', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.4241, lng: 43.3078, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-ramadi-bakr', name: 'الرمادي - حي البكر', nameEn: 'Ramadi - Al-Bakr', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.4168, lng: 43.3240, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-ramadi-qattana', name: 'الرمادي - حي القطانة', nameEn: 'Ramadi - Al-Qattana', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.4295, lng: 43.2950, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-ramadi-aziziya', name: 'الرمادي - حي العزيزية', nameEn: 'Ramadi - Al-Aziziya', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.4272, lng: 43.2918, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-ramadi-sufiya', name: 'الرمادي - الصوفية', nameEn: 'Ramadi - Al-Sufiya', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.4385, lng: 43.3460, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-ramadi-albualwan', name: 'الرمادي - البوعلوان', nameEn: 'Ramadi - Albu Alwan', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.4360, lng: 43.2790, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-ramadi-sijariya', name: 'الرمادي - السجارية', nameEn: 'Ramadi - Al-Sijariya', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.4190, lng: 43.3790, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-ramadi-5kilo', name: 'الرمادي - الخمسة كيلو', nameEn: 'Ramadi - 5 Kilo', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.4250, lng: 43.2310, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-ramadi-jazeera', name: 'الرمادي - الجزيرة (البوفراج والبوذياب)', nameEn: 'Ramadi - Al-Jazeera', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.4570, lng: 43.3020, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-fallujah', name: 'الفلوجة', nameEn: 'Fallujah', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.3533, lng: 43.7844, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-amiriya-fallujah', name: 'عامرية الفلوجة', nameEn: 'Amiriyat Al-Fallujah', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.1750, lng: 43.8900, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-saqlawiya', name: 'الصقلاوية', nameEn: 'Al-Saqlawiya', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.3983, lng: 43.7042, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-hit', name: 'هيت', nameEn: 'Hit', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.6417, lng: 42.8250, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-kubaisa', name: 'كبيسة', nameEn: 'Kubaisa', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.5936, lng: 42.6161, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-baghdadi', name: 'البغدادي', nameEn: 'Al-Baghdadi', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.8542, lng: 42.5494, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-haditha', name: 'حديثة', nameEn: 'Haditha', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 34.1378, lng: 42.3789, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-anah', name: 'عنه', nameEn: 'Anah', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 34.3683, lng: 41.9833, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-rawa', name: 'راوة', nameEn: 'Rawa', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 34.4667, lng: 41.9167, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-qaim', name: 'القائم', nameEn: 'Al-Qaim', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 34.3611, lng: 41.0806, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-rumana', name: 'الرمانة', nameEn: 'Al-Rumana', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 34.4394, lng: 41.1061, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-rutba', name: 'الرطبة', nameEn: 'Al-Rutba', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.0381, lng: 40.2858, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-nukhaib', name: 'النخيب', nameEn: 'Al-Nukhaib', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 32.0411, lng: 42.2547, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-habbaniya', name: 'الحبانية', nameEn: 'Habbaniyah', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.3703, lng: 43.5786, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-khalidiya', name: 'الخالدية', nameEn: 'Khalidiya', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.3833, lng: 43.5167, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-karma', name: 'الكرمة', nameEn: 'Al-Karmah', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'الأنبار', governorateEn: 'Al-Anbar', lat: 33.4500, lng: 43.9167, timezone: 3, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'iq-baghdad',
            name: 'بغداد',
            nameEn: 'Baghdad',
            cities: [
              { id: 'iq-baghdad-center', name: 'بغداد (المركز)', nameEn: 'Baghdad (Center)', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'بغداد', governorateEn: 'Baghdad', lat: 33.3152, lng: 44.3661, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-karkh', name: 'الكرخ', nameEn: 'Al-Karkh', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'بغداد', governorateEn: 'Baghdad', lat: 33.3267, lng: 44.3833, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-rusafa', name: 'الرصافة', nameEn: 'Al-Rusafa', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'بغداد', governorateEn: 'Baghdad', lat: 33.3400, lng: 44.4000, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-kadhimiya', name: 'الكاظمية', nameEn: 'Al-Kadhimiya', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'بغداد', governorateEn: 'Baghdad', lat: 33.3800, lng: 44.3400, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-adhamiyah', name: 'الأعظمية', nameEn: 'Al-Adhamiyah', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'بغداد', governorateEn: 'Baghdad', lat: 33.3700, lng: 44.3600, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-sadr-city', name: 'مدينة الصدر', nameEn: 'Sadr City', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'بغداد', governorateEn: 'Baghdad', lat: 33.3889, lng: 44.4556, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-mahmoudiyah', name: 'المحمودية', nameEn: 'Al-Mahmoudiyah', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'بغداد', governorateEn: 'Baghdad', lat: 33.0617, lng: 44.3608, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-abu-ghraib', name: 'أبو غريب', nameEn: 'Abu Ghraib', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'بغداد', governorateEn: 'Baghdad', lat: 33.3106, lng: 44.1814, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-madain', name: 'المدائن', nameEn: 'Al-Madain', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'بغداد', governorateEn: 'Baghdad', lat: 33.1000, lng: 44.5833, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-taji', name: 'التاجي', nameEn: 'Al-Taji', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'بغداد', governorateEn: 'Baghdad', lat: 33.5167, lng: 44.2500, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-tarmiyah', name: 'الطارمية', nameEn: 'Al-Tarmiyah', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'بغداد', governorateEn: 'Baghdad', lat: 33.6667, lng: 44.3667, timezone: 3, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'iq-nineveh',
            name: 'نينوى',
            nameEn: 'Nineveh',
            cities: [
              { id: 'iq-mosul', name: 'الموصل', nameEn: 'Mosul', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'نينوى', governorateEn: 'Nineveh', lat: 36.3400, lng: 43.1300, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-tal-afar', name: 'تلعفر', nameEn: 'Tal Afar', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'نينوى', governorateEn: 'Nineveh', lat: 36.3769, lng: 42.4497, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-sinjar', name: 'سنجار', nameEn: 'Sinjar', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'نينوى', governorateEn: 'Nineveh', lat: 36.3208, lng: 41.8603, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-hamdaniya', name: 'الحمدانية (قرقوش)', nameEn: 'Al-Hamdaniya', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'نينوى', governorateEn: 'Nineveh', lat: 36.2700, lng: 43.3769, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-shekhan', name: 'الشيخان (عين سفني)', nameEn: 'Al-Shekhan', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'نينوى', governorateEn: 'Nineveh', lat: 36.7000, lng: 43.3500, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-telkaif', name: 'تلكيف', nameEn: 'Tel Kaif', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'نينوى', governorateEn: 'Nineveh', lat: 36.4917, lng: 43.1361, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-bashiqa', name: 'بعشيقة', nameEn: 'Bashiqa', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'نينوى', governorateEn: 'Nineveh', lat: 36.4528, lng: 43.3444, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-hatra', name: 'الحضر', nameEn: 'Hatra', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'نينوى', governorateEn: 'Nineveh', lat: 35.5897, lng: 42.7169, timezone: 3, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'iq-basra',
            name: 'البصرة',
            nameEn: 'Basra',
            cities: [
              { id: 'iq-basra-center', name: 'البصرة (المركز)', nameEn: 'Basra (Center)', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'البصرة', governorateEn: 'Basra', lat: 30.5081, lng: 47.7835, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-zubair', name: 'الزبير', nameEn: 'Al-Zubair', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'البصرة', governorateEn: 'Basra', lat: 30.3906, lng: 47.7022, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-qurna', name: 'القرنة', nameEn: 'Al-Qurna', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'البصرة', governorateEn: 'Basra', lat: 31.0150, lng: 47.4300, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-shatt-arab', name: 'شط العرب', nameEn: 'Shatt Al-Arab', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'البصرة', governorateEn: 'Basra', lat: 30.5500, lng: 47.8500, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-abu-khaseeb', name: 'أبو الخصيب', nameEn: 'Abu Al-Khaseeb', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'البصرة', governorateEn: 'Basra', lat: 30.4500, lng: 47.9800, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-faw', name: 'الفاو', nameEn: 'Al-Faw', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'البصرة', governorateEn: 'Basra', lat: 29.9744, lng: 48.4731, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-mudaynah', name: 'المدينة', nameEn: 'Al-Mudaynah', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'البصرة', governorateEn: 'Basra', lat: 30.9167, lng: 47.2667, timezone: 3, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'iq-erbil',
            name: 'أربيل',
            nameEn: 'Erbil',
            cities: [
              { id: 'iq-erbil-center', name: 'أربيل (هەولێر)', nameEn: 'Erbil', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'أربيل', governorateEn: 'Erbil', lat: 36.1911, lng: 44.0092, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-soran', name: 'سوران (دیانا)', nameEn: 'Soran', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'أربيل', governorateEn: 'Erbil', lat: 36.6500, lng: 44.5333, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-shaqlawa', name: 'شقلاوة', nameEn: 'Shaqlawa', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'أربيل', governorateEn: 'Erbil', lat: 36.4000, lng: 44.3333, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-rawanduz', name: 'رواندوز', nameEn: 'Rawanduz', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'أربيل', governorateEn: 'Erbil', lat: 36.6167, lng: 44.5167, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-koysinjaq', name: 'كويسنجق (کۆیە)', nameEn: 'Koysinjaq', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'أربيل', governorateEn: 'Erbil', lat: 36.0833, lng: 44.6333, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-khabat', name: 'خبات', nameEn: 'Khabat', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'أربيل', governorateEn: 'Erbil', lat: 36.2667, lng: 43.6833, timezone: 3, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'iq-sulaymaniyah',
            name: 'السليمانية',
            nameEn: 'Sulaymaniyah',
            cities: [
              { id: 'iq-sulaymaniyah-center', name: 'السليمانية', nameEn: 'Sulaymaniyah', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'السليمانية', governorateEn: 'Sulaymaniyah', lat: 35.5608, lng: 45.4372, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-halabja', name: 'حلبجة', nameEn: 'Halabja', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'السليمانية', governorateEn: 'Sulaymaniyah', lat: 35.1833, lng: 45.9833, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-ranya', name: 'رانية', nameEn: 'Ranya', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'السليمانية', governorateEn: 'Sulaymaniyah', lat: 36.2500, lng: 44.8833, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-dokan', name: 'دوكان', nameEn: 'Dokan', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'السليمانية', governorateEn: 'Sulaymaniyah', lat: 35.9500, lng: 44.9667, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-chamchamal', name: 'جمجمال', nameEn: 'Chamchamal', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'السليمانية', governorateEn: 'Sulaymaniyah', lat: 35.5333, lng: 44.8333, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-kalar', name: 'كلار', nameEn: 'Kalar', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'السليمانية', governorateEn: 'Sulaymaniyah', lat: 34.6333, lng: 45.3167, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-penjwen', name: 'بنجوين', nameEn: 'Penjwen', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'السليمانية', governorateEn: 'Sulaymaniyah', lat: 35.6167, lng: 45.9500, timezone: 3, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'iq-duhok',
            name: 'دهوك',
            nameEn: 'Duhok',
            cities: [
              { id: 'iq-duhok-center', name: 'دهوك', nameEn: 'Duhok', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'دهوك', governorateEn: 'Duhok', lat: 36.8667, lng: 42.9833, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-zakho', name: 'زاخو', nameEn: 'Zakho', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'دهوك', governorateEn: 'Duhok', lat: 37.1444, lng: 42.6861, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-amadiya', name: 'العمادية (ئامێدی)', nameEn: 'Amadiya', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'دهوك', governorateEn: 'Duhok', lat: 37.0917, lng: 43.4889, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-semel', name: 'سميل', nameEn: 'Semel', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'دهوك', governorateEn: 'Duhok', lat: 36.8583, lng: 42.8500, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-akre', name: 'عقرة', nameEn: 'Akre', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'دهوك', governorateEn: 'Duhok', lat: 36.7500, lng: 43.8833, timezone: 3, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'iq-kirkuk',
            name: 'كركوك',
            nameEn: 'Kirkuk',
            cities: [
              { id: 'iq-kirkuk-center', name: 'كركوك (المركز)', nameEn: 'Kirkuk', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'كركوك', governorateEn: 'Kirkuk', lat: 35.4681, lng: 44.3922, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-hawija', name: 'الحويجة', nameEn: 'Hawija', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'كركوك', governorateEn: 'Kirkuk', lat: 35.3256, lng: 43.7739, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-daquq', name: 'داقوق', nameEn: 'Daquq', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'كركوك', governorateEn: 'Kirkuk', lat: 35.0833, lng: 44.4500, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-dibs', name: 'الدبس', nameEn: 'Dibs', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'كركوك', governorateEn: 'Kirkuk', lat: 35.6833, lng: 44.1167, timezone: 3, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'iq-najaf',
            name: 'النجف الأشرف',
            nameEn: 'Najaf',
            cities: [
              { id: 'iq-najaf-center', name: 'النجف (المركز)', nameEn: 'Najaf', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'النجف الأشرف', governorateEn: 'Najaf', lat: 32.0000, lng: 44.3333, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-kufa', name: 'الكوفة', nameEn: 'Kufa', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'النجف الأشرف', governorateEn: 'Najaf', lat: 32.0300, lng: 44.4000, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-manathera', name: 'المناذرة', nameEn: 'Al-Manathera', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'النجف الأشرف', governorateEn: 'Najaf', lat: 31.8667, lng: 44.5000, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-meshkhab', name: 'المشخاب', nameEn: 'Al-Meshkhab', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'النجف الأشرف', governorateEn: 'Najaf', lat: 31.8000, lng: 44.4833, timezone: 3, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'iq-karbala',
            name: 'كربلاء المقدسة',
            nameEn: 'Karbala',
            cities: [
              { id: 'iq-karbala-center', name: 'كربلاء (المركز)', nameEn: 'Karbala', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'كربلاء المقدسة', governorateEn: 'Karbala', lat: 32.6160, lng: 44.0249, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-ain-tamur', name: 'عين التمر (شثاثا)', nameEn: 'Ain Al-Tamur', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'كربلاء المقدسة', governorateEn: 'Karbala', lat: 32.5667, lng: 43.4833, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-hindiya', name: 'الهندية (طويريج)', nameEn: 'Al-Hindiya', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'كربلاء المقدسة', governorateEn: 'Karbala', lat: 32.5500, lng: 44.2333, timezone: 3, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'iq-babylon',
            name: 'بابل',
            nameEn: 'Babylon',
            cities: [
              { id: 'iq-hillah', name: 'الحلة', nameEn: 'Hillah', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'بابل', governorateEn: 'Babylon', lat: 32.4833, lng: 44.4333, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-musayyib', name: 'المسيب', nameEn: 'Musayyib', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'بابل', governorateEn: 'Babylon', lat: 32.7833, lng: 44.2833, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-mahawil', name: 'المحاويل', nameEn: 'Al-Mahawil', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'بابل', governorateEn: 'Babylon', lat: 32.6500, lng: 44.4000, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-iskandariya', name: 'الإسكندرية', nameEn: 'Iskandariya', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'بابل', governorateEn: 'Babylon', lat: 32.9000, lng: 44.3500, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-kifl', name: 'الكفل', nameEn: 'Al-Kifl', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'بابل', governorateEn: 'Babylon', lat: 32.2228, lng: 44.3756, timezone: 3, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'iq-saladin',
            name: 'صلاح الدين',
            nameEn: 'Saladin',
            cities: [
              { id: 'iq-tikrit', name: 'تكريت', nameEn: 'Tikrit', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'صلاح الدين', governorateEn: 'Saladin', lat: 34.6078, lng: 43.6786, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-samarra', name: 'سامراء', nameEn: 'Samarra', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'صلاح الدين', governorateEn: 'Saladin', lat: 34.1983, lng: 43.8742, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-baiji', name: 'بيجي', nameEn: 'Baiji', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'صلاح الدين', governorateEn: 'Saladin', lat: 34.9303, lng: 43.4889, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-balad', name: 'بلد', nameEn: 'Balad', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'صلاح الدين', governorateEn: 'Saladin', lat: 34.0167, lng: 44.1500, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-dujail', name: 'الدجيل', nameEn: 'Dujail', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'صلاح الدين', governorateEn: 'Saladin', lat: 33.8833, lng: 44.2333, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-shirqat', name: 'الشرقاط', nameEn: 'Al-Shirqat', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'صلاح الدين', governorateEn: 'Saladin', lat: 35.5000, lng: 43.2333, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-tuz', name: 'طوزخورماتو', nameEn: 'Tuz Khurmatu', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'صلاح الدين', governorateEn: 'Saladin', lat: 34.8833, lng: 44.6333, timezone: 3, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'iq-diyala',
            name: 'ديالى',
            nameEn: 'Diyala',
            cities: [
              { id: 'iq-baqubah', name: 'بعقوبة', nameEn: 'Baqubah', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'ديالى', governorateEn: 'Diyala', lat: 33.7444, lng: 44.6467, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-khanaqin', name: 'خانقين', nameEn: 'Khanaqin', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'ديالى', governorateEn: 'Diyala', lat: 34.3575, lng: 45.3853, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-muqdadiyah', name: 'المقدادية (شهربان)', nameEn: 'Al-Muqdadiyah', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'ديالى', governorateEn: 'Diyala', lat: 33.9786, lng: 44.9358, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-khalis', name: 'الخالص', nameEn: 'Al-Khalis', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'ديالى', governorateEn: 'Diyala', lat: 33.8500, lng: 44.5333, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-baladruz', name: 'بلدروز', nameEn: 'Balad Ruz', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'ديالى', governorateEn: 'Diyala', lat: 33.7000, lng: 45.0667, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-mandali', name: 'مندلي', nameEn: 'Mandali', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'ديالى', governorateEn: 'Diyala', lat: 33.7500, lng: 45.5500, timezone: 3, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'iq-wasit',
            name: 'واسط',
            nameEn: 'Wasit',
            cities: [
              { id: 'iq-kut', name: 'الكوت', nameEn: 'Kut', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'واسط', governorateEn: 'Wasit', lat: 32.5117, lng: 45.8167, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-suwaira', name: 'الصويرة', nameEn: 'Al-Suwaira', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'واسط', governorateEn: 'Wasit', lat: 32.9256, lng: 44.7739, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-hayy', name: 'الحي', nameEn: 'Al-Hayy', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'واسط', governorateEn: 'Wasit', lat: 32.1667, lng: 46.0500, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-numaniyah', name: 'النعمانية', nameEn: 'Al-Numaniyah', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'واسط', governorateEn: 'Wasit', lat: 32.5500, lng: 45.4167, timezone: 3, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'iq-maysan',
            name: 'ميسان',
            nameEn: 'Maysan',
            cities: [
              { id: 'iq-amarah', name: 'العمارة', nameEn: 'Amarah', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'ميسان', governorateEn: 'Maysan', lat: 31.8439, lng: 47.1444, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-ali-gharbi', name: 'علي الغربي', nameEn: 'Ali Al-Gharbi', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'ميسان', governorateEn: 'Maysan', lat: 32.4667, lng: 46.6833, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-maymouna', name: 'الميمونة', nameEn: 'Al-Maymouna', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'ميسان', governorateEn: 'Maysan', lat: 31.7500, lng: 46.9667, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-qal-at-saleh', name: 'قلعة صالح', nameEn: 'Qal\'at Saleh', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'ميسان', governorateEn: 'Maysan', lat: 31.5167, lng: 47.2833, timezone: 3, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'iq-dhi-qar',
            name: 'ذي قار',
            nameEn: 'Dhi Qar',
            cities: [
              { id: 'iq-nasiriyah', name: 'الناصرية', nameEn: 'Nasiriyah', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'ذي قار', governorateEn: 'Dhi Qar', lat: 31.0539, lng: 46.2575, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-shatra', name: 'الشطرة', nameEn: 'Al-Shatrah', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'ذي قار', governorateEn: 'Dhi Qar', lat: 31.4167, lng: 46.1667, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-rifai', name: 'الرفاعي', nameEn: 'Al-Rifa\'i', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'ذي قار', governorateEn: 'Dhi Qar', lat: 31.6500, lng: 46.0667, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-suq-shuyukh', name: 'سوق الشيوخ', nameEn: 'Suq Al-Shuyukh', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'ذي قار', governorateEn: 'Dhi Qar', lat: 30.8833, lng: 46.4667, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-chibayish', name: 'الجبايش', nameEn: 'Al-Chibayish', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'ذي قار', governorateEn: 'Dhi Qar', lat: 30.9500, lng: 47.0167, timezone: 3, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'iq-muthanna',
            name: 'المثنى',
            nameEn: 'Al-Muthanna',
            cities: [
              { id: 'iq-samawah', name: 'السماوة', nameEn: 'Samawah', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'المثنى', governorateEn: 'Al-Muthanna', lat: 31.3167, lng: 45.2833, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-rumaitha', name: 'الرميثة', nameEn: 'Al-Rumaitha', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'المثنى', governorateEn: 'Al-Muthanna', lat: 31.5256, lng: 45.2044, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-khidhir', name: 'الخضر', nameEn: 'Al-Khidhir', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'المثنى', governorateEn: 'Al-Muthanna', lat: 31.1833, lng: 45.5500, timezone: 3, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'iq-qadisiyyah',
            name: 'القادسية',
            nameEn: 'Al-Qadisiyyah',
            cities: [
              { id: 'iq-diwaniyah', name: 'الديوانية', nameEn: 'Diwaniyah', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'القادسية', governorateEn: 'Al-Qadisiyyah', lat: 31.9922, lng: 44.9250, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-afak', name: 'عفك', nameEn: 'Afak', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'القادسية', governorateEn: 'Al-Qadisiyyah', lat: 32.0667, lng: 45.2500, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'iq-shamiya', name: 'الشامية', nameEn: 'Al-Shamiya', country: 'العراق', countryEn: 'Iraq', continent: 'آسيا', continentEn: 'Asia', governorate: 'القادسية', governorateEn: 'Al-Qadisiyyah', lat: 31.9667, lng: 44.6000, timezone: 3, defaultMethod: 'Egypt' }
            ]
          }
        ]
      },

      // المملكة العربية السعودية (كافة المناطق الإدارية والمدن)
      {
        id: 'sa',
        name: 'المملكة العربية السعودية',
        nameEn: 'Saudi Arabia',
        continent: 'asia',
        governorates: [
          {
            id: 'sa-makkah',
            name: 'منطقة مكة المكرمة',
            nameEn: 'Makkah Region',
            cities: [
              { id: 'sa-makkah-city', name: 'مكة المكرمة', nameEn: 'Makkah', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'منطقة مكة المكرمة', governorateEn: 'Makkah Region', lat: 21.4225, lng: 39.8262, timezone: 3, defaultMethod: 'UmmAlQura' },
              { id: 'sa-jeddah', name: 'جدة', nameEn: 'Jeddah', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'منطقة مكة المكرمة', governorateEn: 'Makkah Region', lat: 21.4858, lng: 39.1925, timezone: 3, defaultMethod: 'UmmAlQura' },
              { id: 'sa-taif', name: 'الطائف', nameEn: 'Taif', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'منطقة مكة المكرمة', governorateEn: 'Makkah Region', lat: 21.2854, lng: 40.4244, timezone: 3, defaultMethod: 'UmmAlQura' },
              { id: 'sa-qunfudhah', name: 'القنفذة', nameEn: 'Al-Qunfudhah', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'منطقة مكة المكرمة', governorateEn: 'Makkah Region', lat: 19.1278, lng: 41.0789, timezone: 3, defaultMethod: 'UmmAlQura' },
              { id: 'sa-rabigh', name: 'رابغ', nameEn: 'Rabigh', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'منطقة مكة المكرمة', governorateEn: 'Makkah Region', lat: 22.7986, lng: 39.0347, timezone: 3, defaultMethod: 'UmmAlQura' }
            ]
          },
          {
            id: 'sa-madinah',
            name: 'منطقة المدينة المنورة',
            nameEn: 'Madinah Region',
            cities: [
              { id: 'sa-madinah-city', name: 'المدينة المنورة', nameEn: 'Madinah', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'منطقة المدينة المنورة', governorateEn: 'Madinah Region', lat: 24.5247, lng: 39.5692, timezone: 3, defaultMethod: 'UmmAlQura' },
              { id: 'sa-yanbu', name: 'ينبع', nameEn: 'Yanbu', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'منطقة المدينة المنورة', governorateEn: 'Madinah Region', lat: 24.0891, lng: 38.0637, timezone: 3, defaultMethod: 'UmmAlQura' },
              { id: 'sa-ula', name: 'العلا', nameEn: 'Al-Ula', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'منطقة المدينة المنورة', governorateEn: 'Madinah Region', lat: 26.6167, lng: 37.9167, timezone: 3, defaultMethod: 'UmmAlQura' },
              { id: 'sa-badr', name: 'بدر', nameEn: 'Badr', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'منطقة المدينة المنورة', governorateEn: 'Madinah Region', lat: 23.7833, lng: 38.7833, timezone: 3, defaultMethod: 'UmmAlQura' }
            ]
          },
          {
            id: 'sa-riyadh',
            name: 'منطقة الرياض',
            nameEn: 'Riyadh Region',
            cities: [
              { id: 'sa-riyadh-city', name: 'الرياض', nameEn: 'Riyadh', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'منطقة الرياض', governorateEn: 'Riyadh Region', lat: 24.7136, lng: 46.6753, timezone: 3, defaultMethod: 'UmmAlQura' },
              { id: 'sa-kharj', name: 'الخرج', nameEn: 'Al-Kharj', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'منطقة الرياض', governorateEn: 'Riyadh Region', lat: 24.1554, lng: 47.3120, timezone: 3, defaultMethod: 'UmmAlQura' },
              { id: 'sa-diriyah', name: 'الدرعية', nameEn: 'Diriyah', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'منطقة الرياض', governorateEn: 'Riyadh Region', lat: 24.7333, lng: 46.5833, timezone: 3, defaultMethod: 'UmmAlQura' },
              { id: 'sa-dawadmi', name: 'الدوادمي', nameEn: 'Dawadmi', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'منطقة الرياض', governorateEn: 'Riyadh Region', lat: 24.5078, lng: 44.3922, timezone: 3, defaultMethod: 'UmmAlQura' },
              { id: 'sa-majmaah', name: 'المجمعة', nameEn: 'Al-Majma\'ah', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'منطقة الرياض', governorateEn: 'Riyadh Region', lat: 25.9042, lng: 45.3439, timezone: 3, defaultMethod: 'UmmAlQura' }
            ]
          },
          {
            id: 'sa-eastern',
            name: 'المنطقة الشرقية',
            nameEn: 'Eastern Province',
            cities: [
              { id: 'sa-dammam', name: 'الدمام', nameEn: 'Dammam', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'المنطقة الشرقية', governorateEn: 'Eastern Province', lat: 26.4207, lng: 50.0888, timezone: 3, defaultMethod: 'UmmAlQura' },
              { id: 'sa-khobar', name: 'الخبر', nameEn: 'Khobar', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'المنطقة الشرقية', governorateEn: 'Eastern Province', lat: 26.2172, lng: 50.1971, timezone: 3, defaultMethod: 'UmmAlQura' },
              { id: 'sa-dhahran', name: 'الظهران', nameEn: 'Dhahran', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'المنطقة الشرقية', governorateEn: 'Eastern Province', lat: 26.2361, lng: 50.0393, timezone: 3, defaultMethod: 'UmmAlQura' },
              { id: 'sa-jubail', name: 'الجبيل', nameEn: 'Jubail', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'المنطقة الشرقية', governorateEn: 'Eastern Province', lat: 27.0174, lng: 49.6583, timezone: 3, defaultMethod: 'UmmAlQura' },
              { id: 'sa-ahsa', name: 'الأحساء (الهفوف)', nameEn: 'Al-Ahsa', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'المنطقة الشرقية', governorateEn: 'Eastern Province', lat: 25.3800, lng: 49.5853, timezone: 3, defaultMethod: 'UmmAlQura' },
              { id: 'sa-qatif', name: 'القطيف', nameEn: 'Qatif', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'المنطقة الشرقية', governorateEn: 'Eastern Province', lat: 26.5653, lng: 50.0125, timezone: 3, defaultMethod: 'UmmAlQura' },
              { id: 'sa-hafar-batin', name: 'حفر الباطن', nameEn: 'Hafar Al-Batin', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'المنطقة الشرقية', governorateEn: 'Eastern Province', lat: 28.4328, lng: 45.9708, timezone: 3, defaultMethod: 'UmmAlQura' }
            ]
          },
          {
            id: 'sa-qassim',
            name: 'منطقة القصيم',
            nameEn: 'Al-Qassim Region',
            cities: [
              { id: 'sa-buraidah', name: 'بريدة', nameEn: 'Buraidah', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'منطقة القصيم', governorateEn: 'Al-Qassim Region', lat: 26.3592, lng: 43.9818, timezone: 3, defaultMethod: 'UmmAlQura' },
              { id: 'sa-unaizah', name: 'عنيزة', nameEn: 'Unaizah', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'منطقة القصيم', governorateEn: 'Al-Qassim Region', lat: 26.0858, lng: 43.9936, timezone: 3, defaultMethod: 'UmmAlQura' },
              { id: 'sa-rass', name: 'الرس', nameEn: 'Ar-Rass', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'منطقة القصيم', governorateEn: 'Al-Qassim Region', lat: 25.8694, lng: 43.4975, timezone: 3, defaultMethod: 'UmmAlQura' }
            ]
          },
          {
            id: 'sa-asir',
            name: 'منطقة عسير',
            nameEn: 'Asir Region',
            cities: [
              { id: 'sa-abha', name: 'أبها', nameEn: 'Abha', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'منطقة عسير', governorateEn: 'Asir Region', lat: 18.2164, lng: 42.5053, timezone: 3, defaultMethod: 'UmmAlQura' },
              { id: 'sa-khamis', name: 'خميس مشيط', nameEn: 'Khamis Mushait', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'منطقة عسير', governorateEn: 'Asir Region', lat: 18.3000, lng: 42.7333, timezone: 3, defaultMethod: 'UmmAlQura' }
            ]
          },
          {
            id: 'sa-tabuk',
            name: 'منطقة تبوك',
            nameEn: 'Tabuk Region',
            cities: [
              { id: 'sa-tabuk-city', name: 'تبوك', nameEn: 'Tabuk', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'منطقة تبوك', governorateEn: 'Tabuk Region', lat: 28.3835, lng: 36.5662, timezone: 3, defaultMethod: 'UmmAlQura' }
            ]
          },
          {
            id: 'sa-hail',
            name: 'منطقة حائل',
            nameEn: 'Hail Region',
            cities: [
              { id: 'sa-hail-city', name: 'حائل', nameEn: 'Hail', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'منطقة حائل', governorateEn: 'Hail Region', lat: 27.5219, lng: 41.6957, timezone: 3, defaultMethod: 'UmmAlQura' }
            ]
          },
          {
            id: 'sa-jazan',
            name: 'منطقة جازان',
            nameEn: 'Jazan Region',
            cities: [
              { id: 'sa-jazan-city', name: 'جازان', nameEn: 'Jazan', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'منطقة جازان', governorateEn: 'Jazan Region', lat: 16.8892, lng: 42.5511, timezone: 3, defaultMethod: 'UmmAlQura' }
            ]
          },
          {
            id: 'sa-najran',
            name: 'منطقة نجران',
            nameEn: 'Najran Region',
            cities: [
              { id: 'sa-najran-city', name: 'نجران', nameEn: 'Najran', country: 'المملكة العربية السعودية', countryEn: 'Saudi Arabia', continent: 'آسيا', continentEn: 'Asia', governorate: 'منطقة نجران', governorateEn: 'Najran Region', lat: 17.4933, lng: 44.1277, timezone: 3, defaultMethod: 'UmmAlQura' }
            ]
          }
        ]
      },

      // الإمارات العربية المتحدة (كافة الإمارات السبع)
      {
        id: 'ae',
        name: 'الإمارات العربية المتحدة',
        nameEn: 'United Arab Emirates',
        continent: 'asia',
        governorates: [
          {
            id: 'ae-abudhabi',
            name: 'إمارة أبوظبي',
            nameEn: 'Abu Dhabi',
            cities: [
              { id: 'ae-abudhabi-city', name: 'أبوظبي', nameEn: 'Abu Dhabi', country: 'الإمارات العربية المتحدة', countryEn: 'United Arab Emirates', continent: 'آسيا', continentEn: 'Asia', governorate: 'إمارة أبوظبي', governorateEn: 'Abu Dhabi', lat: 24.4539, lng: 54.3773, timezone: 4, defaultMethod: 'UmmAlQura' },
              { id: 'ae-alain', name: 'العين', nameEn: 'Al Ain', country: 'الإمارات العربية المتحدة', countryEn: 'United Arab Emirates', continent: 'آسيا', continentEn: 'Asia', governorate: 'إمارة أبوظبي', governorateEn: 'Abu Dhabi', lat: 24.2075, lng: 55.7447, timezone: 4, defaultMethod: 'UmmAlQura' }
            ]
          },
          {
            id: 'ae-dubai',
            name: 'إمارة دبي',
            nameEn: 'Dubai',
            cities: [
              { id: 'ae-dubai-city', name: 'دبي', nameEn: 'Dubai', country: 'الإمارات العربية المتحدة', countryEn: 'United Arab Emirates', continent: 'آسيا', continentEn: 'Asia', governorate: 'إمارة دبي', governorateEn: 'Dubai', lat: 25.2048, lng: 55.2708, timezone: 4, defaultMethod: 'UmmAlQura' }
            ]
          },
          {
            id: 'ae-sharjah',
            name: 'إمارة الشارقة',
            nameEn: 'Sharjah',
            cities: [
              { id: 'ae-sharjah-city', name: 'الشارقة', nameEn: 'Sharjah', country: 'الإمارات العربية المتحدة', countryEn: 'United Arab Emirates', continent: 'آسيا', continentEn: 'Asia', governorate: 'إمارة الشارقة', governorateEn: 'Sharjah', lat: 25.3573, lng: 55.4033, timezone: 4, defaultMethod: 'UmmAlQura' },
              { id: 'ae-khorfakkan', name: 'خورفكان', nameEn: 'Khor Fakkan', country: 'الإمارات العربية المتحدة', countryEn: 'United Arab Emirates', continent: 'آسيا', continentEn: 'Asia', governorate: 'إمارة الشارقة', governorateEn: 'Sharjah', lat: 25.3314, lng: 56.3419, timezone: 4, defaultMethod: 'UmmAlQura' }
            ]
          },
          {
            id: 'ae-ajman',
            name: 'إمارة عجمان',
            nameEn: 'Ajman',
            cities: [
              { id: 'ae-ajman-city', name: 'عجمان', nameEn: 'Ajman', country: 'الإمارات العربية المتحدة', countryEn: 'United Arab Emirates', continent: 'آسيا', continentEn: 'Asia', governorate: 'إمارة عجمان', governorateEn: 'Ajman', lat: 25.4052, lng: 55.5136, timezone: 4, defaultMethod: 'UmmAlQura' }
            ]
          },
          {
            id: 'ae-rak',
            name: 'إمارة رأس الخيمة',
            nameEn: 'Ras Al Khaimah',
            cities: [
              { id: 'ae-rak-city', name: 'رأس الخيمة', nameEn: 'Ras Al Khaimah', country: 'الإمارات العربية المتحدة', countryEn: 'United Arab Emirates', continent: 'آسيا', continentEn: 'Asia', governorate: 'إمارة رأس الخيمة', governorateEn: 'Ras Al Khaimah', lat: 25.7895, lng: 55.9432, timezone: 4, defaultMethod: 'UmmAlQura' }
            ]
          },
          {
            id: 'ae-fujairah',
            name: 'إمارة الفجيرة',
            nameEn: 'Fujairah',
            cities: [
              { id: 'ae-fujairah-city', name: 'الفجيرة', nameEn: 'Fujairah', country: 'الإمارات العربية المتحدة', countryEn: 'United Arab Emirates', continent: 'آسيا', continentEn: 'Asia', governorate: 'إمارة الفجيرة', governorateEn: 'Fujairah', lat: 25.1288, lng: 56.3265, timezone: 4, defaultMethod: 'UmmAlQura' }
            ]
          },
          {
            id: 'ae-ummalquwain',
            name: 'إمارة أم القيوين',
            nameEn: 'Umm Al Quwain',
            cities: [
              { id: 'ae-ummalquwain-city', name: 'أم القيوين', nameEn: 'Umm Al Quwain', country: 'الإمارات العربية المتحدة', countryEn: 'United Arab Emirates', continent: 'آسيا', continentEn: 'Asia', governorate: 'إمارة أم القيوين', governorateEn: 'Umm Al Quwain', lat: 25.5647, lng: 55.5552, timezone: 4, defaultMethod: 'UmmAlQura' }
            ]
          }
        ]
      },

      // دولة الكويت
      {
        id: 'kw',
        name: 'الكويت',
        nameEn: 'Kuwait',
        continent: 'asia',
        governorates: [
          {
            id: 'kw-capital',
            name: 'محافظة العاصمة',
            nameEn: 'Capital Governorate',
            cities: [
              { id: 'kw-kuwait-city', name: 'مدينة الكويت', nameEn: 'Kuwait City', country: 'الكويت', countryEn: 'Kuwait', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة العاصمة', governorateEn: 'Capital Governorate', lat: 29.3759, lng: 47.9774, timezone: 3, defaultMethod: 'Kuwait' }
            ]
          },
          {
            id: 'kw-hawalli',
            name: 'محافظة حولي',
            nameEn: 'Hawalli Governorate',
            cities: [
              { id: 'kw-hawalli-city', name: 'حولي', nameEn: 'Hawalli', country: 'الكويت', countryEn: 'Kuwait', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة حولي', governorateEn: 'Hawalli Governorate', lat: 29.3328, lng: 48.0281, timezone: 3, defaultMethod: 'Kuwait' },
              { id: 'kw-salmiya', name: 'السالمية', nameEn: 'Salmiya', country: 'الكويت', countryEn: 'Kuwait', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة حولي', governorateEn: 'Hawalli Governorate', lat: 29.3344, lng: 48.0772, timezone: 3, defaultMethod: 'Kuwait' }
            ]
          },
          {
            id: 'kw-ahmadi',
            name: 'محافظة الأحمدي',
            nameEn: 'Ahmadi Governorate',
            cities: [
              { id: 'kw-ahmadi-city', name: 'الأحمدي', nameEn: 'Ahmadi', country: 'الكويت', countryEn: 'Kuwait', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة الأحمدي', governorateEn: 'Ahmadi Governorate', lat: 29.0769, lng: 48.0839, timezone: 3, defaultMethod: 'Kuwait' }
            ]
          },
          {
            id: 'kw-jahra',
            name: 'محافظة الجهراء',
            nameEn: 'Jahra Governorate',
            cities: [
              { id: 'kw-jahra-city', name: 'الجهراء', nameEn: 'Jahra', country: 'الكويت', countryEn: 'Kuwait', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة الجهراء', governorateEn: 'Jahra Governorate', lat: 29.3375, lng: 47.6581, timezone: 3, defaultMethod: 'Kuwait' }
            ]
          }
        ]
      },

      // دولة قطر
      {
        id: 'qa',
        name: 'قطر',
        nameEn: 'Qatar',
        continent: 'asia',
        governorates: [
          {
            id: 'qa-doha',
            name: 'بلدية الدوحة',
            nameEn: 'Doha',
            cities: [
              { id: 'qa-doha-city', name: 'الدوحة', nameEn: 'Doha', country: 'قطر', countryEn: 'Qatar', continent: 'آسيا', continentEn: 'Asia', governorate: 'بلدية الدوحة', governorateEn: 'Doha', lat: 25.2854, lng: 51.5310, timezone: 3, defaultMethod: 'UmmAlQura' }
            ]
          },
          {
            id: 'qa-rayyan',
            name: 'بلدية الريان',
            nameEn: 'Al Rayyan',
            cities: [
              { id: 'qa-rayyan-city', name: 'الريان', nameEn: 'Al Rayyan', country: 'قطر', countryEn: 'Qatar', continent: 'آسيا', continentEn: 'Asia', governorate: 'بلدية الريان', governorateEn: 'Al Rayyan', lat: 25.2919, lng: 51.4244, timezone: 3, defaultMethod: 'UmmAlQura' }
            ]
          },
          {
            id: 'qa-wakrah',
            name: 'بلدية الوكرة',
            nameEn: 'Al Wakrah',
            cities: [
              { id: 'qa-wakrah-city', name: 'الوكرة', nameEn: 'Al Wakrah', country: 'قطر', countryEn: 'Qatar', continent: 'آسيا', continentEn: 'Asia', governorate: 'بلدية الوكرة', governorateEn: 'Al Wakrah', lat: 25.1768, lng: 51.6034, timezone: 3, defaultMethod: 'UmmAlQura' }
            ]
          }
        ]
      },

      // مملكة البحرين
      {
        id: 'bh',
        name: 'البحرين',
        nameEn: 'Bahrain',
        continent: 'asia',
        governorates: [
          {
            id: 'bh-capital',
            name: 'محافظة العاصمة',
            nameEn: 'Capital Governorate',
            cities: [
              { id: 'bh-manama', name: 'المنامة', nameEn: 'Manama', country: 'البحرين', countryEn: 'Bahrain', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة العاصمة', governorateEn: 'Capital Governorate', lat: 26.2285, lng: 50.5860, timezone: 3, defaultMethod: 'UmmAlQura' }
            ]
          },
          {
            id: 'bh-muharraq',
            name: 'محافظة المحرق',
            nameEn: 'Muharraq Governorate',
            cities: [
              { id: 'bh-muharraq-city', name: 'المحرق', nameEn: 'Muharraq', country: 'البحرين', countryEn: 'Bahrain', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة المحرق', governorateEn: 'Muharraq Governorate', lat: 26.2572, lng: 50.6119, timezone: 3, defaultMethod: 'UmmAlQura' },
              { id: 'bh-riffa', name: 'الرفاع', nameEn: 'Riffa', country: 'البحرين', countryEn: 'Bahrain', continent: 'آسيا', continentEn: 'Asia', governorate: 'المحافظة الجنوبية', governorateEn: 'Southern Governorate', lat: 26.1300, lng: 50.5550, timezone: 3, defaultMethod: 'UmmAlQura' }
            ]
          }
        ]
      },

      // سلطنة عُمان
      {
        id: 'om',
        name: 'سلطنة عُمان',
        nameEn: 'Oman',
        continent: 'asia',
        governorates: [
          {
            id: 'om-muscat',
            name: 'محافظة مسقط',
            nameEn: 'Muscat Governorate',
            cities: [
              { id: 'om-muscat-city', name: 'مسقط', nameEn: 'Muscat', country: 'سلطنة عُمان', countryEn: 'Oman', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة مسقط', governorateEn: 'Muscat Governorate', lat: 23.5880, lng: 58.3829, timezone: 4, defaultMethod: 'UmmAlQura' },
              { id: 'om-seeb', name: 'السيب', nameEn: 'Seeb', country: 'سلطنة عُمان', countryEn: 'Oman', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة مسقط', governorateEn: 'Muscat Governorate', lat: 23.6703, lng: 58.1891, timezone: 4, defaultMethod: 'UmmAlQura' }
            ]
          },
          {
            id: 'om-dhofar',
            name: 'محافظة ظفار',
            nameEn: 'Dhofar Governorate',
            cities: [
              { id: 'om-salalah', name: 'صلالة', nameEn: 'Salalah', country: 'سلطنة عُمان', countryEn: 'Oman', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة ظفار', governorateEn: 'Dhofar Governorate', lat: 17.0151, lng: 54.0924, timezone: 4, defaultMethod: 'UmmAlQura' }
            ]
          },
          {
            id: 'om-batinah',
            name: 'محافظة شمال الباطنة',
            nameEn: 'North Al Batinah',
            cities: [
              { id: 'om-sohar', name: 'صحار', nameEn: 'Sohar', country: 'سلطنة عُمان', countryEn: 'Oman', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة شمال الباطنة', governorateEn: 'North Al Batinah', lat: 24.3461, lng: 56.7075, timezone: 4, defaultMethod: 'UmmAlQura' },
              { id: 'om-nizwa', name: 'نزوى', nameEn: 'Nizwa', country: 'سلطنة عُمان', countryEn: 'Oman', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة الداخلية', governorateEn: 'Al Dakhiliyah', lat: 22.9333, lng: 57.5333, timezone: 4, defaultMethod: 'UmmAlQura' }
            ]
          }
        ]
      },

      // الجمهورية اليمنية
      {
        id: 'ye',
        name: 'اليمن',
        nameEn: 'Yemen',
        continent: 'asia',
        governorates: [
          {
            id: 'ye-sanaa',
            name: 'أمانة العاصمة / صنعاء',
            nameEn: 'Sana\'a',
            cities: [
              { id: 'ye-sanaa-city', name: 'صنعاء', nameEn: 'Sana\'a', country: 'اليمن', countryEn: 'Yemen', continent: 'آسيا', continentEn: 'Asia', governorate: 'أمانة العاصمة', governorateEn: 'Sana\'a', lat: 15.3694, lng: 44.1910, timezone: 3, defaultMethod: 'UmmAlQura' }
            ]
          },
          {
            id: 'ye-aden',
            name: 'محافظة عدن',
            nameEn: 'Aden',
            cities: [
              { id: 'ye-aden-city', name: 'عدن', nameEn: 'Aden', country: 'اليمن', countryEn: 'Yemen', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة عدن', governorateEn: 'Aden', lat: 12.7855, lng: 45.0187, timezone: 3, defaultMethod: 'UmmAlQura' }
            ]
          },
          {
            id: 'ye-taiz',
            name: 'محافظة تعز',
            nameEn: 'Taiz',
            cities: [
              { id: 'ye-taiz-city', name: 'تعز', nameEn: 'Taiz', country: 'اليمن', countryEn: 'Yemen', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة تعز', governorateEn: 'Taiz', lat: 13.5795, lng: 44.0209, timezone: 3, defaultMethod: 'UmmAlQura' }
            ]
          },
          {
            id: 'ye-hodeidah',
            name: 'محافظة الحديدة',
            nameEn: 'Al Hodeidah',
            cities: [
              { id: 'ye-hodeidah-city', name: 'الحديدة', nameEn: 'Al Hodeidah', country: 'اليمن', countryEn: 'Yemen', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة الحديدة', governorateEn: 'Al Hodeidah', lat: 14.7978, lng: 42.9545, timezone: 3, defaultMethod: 'UmmAlQura' },
              { id: 'ye-mukalla', name: 'المكلا', nameEn: 'Al Mukalla', country: 'اليمن', countryEn: 'Yemen', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة حضرموت', governorateEn: 'Hadhramaut', lat: 14.5425, lng: 49.1242, timezone: 3, defaultMethod: 'UmmAlQura' }
            ]
          }
        ]
      },

      // المملكة الأردنية الهاشمية
      {
        id: 'jo',
        name: 'الأردن',
        nameEn: 'Jordan',
        continent: 'asia',
        governorates: [
          {
            id: 'jo-amman',
            name: 'محافظة العاصمة (عمّان)',
            nameEn: 'Amman Governorate',
            cities: [
              { id: 'jo-amman-city', name: 'عمّان', nameEn: 'Amman', country: 'الأردن', countryEn: 'Jordan', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة العاصمة', governorateEn: 'Amman', lat: 31.9454, lng: 35.9284, timezone: 3, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'jo-zarqa',
            name: 'محافظة الزرقاء',
            nameEn: 'Zarqa Governorate',
            cities: [
              { id: 'jo-zarqa-city', name: 'الزرقاء', nameEn: 'Zarqa', country: 'الأردن', countryEn: 'Jordan', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة الزرقاء', governorateEn: 'Zarqa', lat: 32.0608, lng: 36.0942, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'jo-russeifa', name: 'الرصيفة', nameEn: 'Russeifa', country: 'الأردن', countryEn: 'Jordan', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة الزرقاء', governorateEn: 'Zarqa', lat: 32.0178, lng: 36.0464, timezone: 3, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'jo-irbid',
            name: 'محافظة إربد',
            nameEn: 'Irbid Governorate',
            cities: [
              { id: 'jo-irbid-city', name: 'إربد', nameEn: 'Irbid', country: 'الأردن', countryEn: 'Jordan', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة إربد', governorateEn: 'Irbid', lat: 32.5556, lng: 35.8500, timezone: 3, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'jo-aqaba',
            name: 'محافظة العقبة',
            nameEn: 'Aqaba Governorate',
            cities: [
              { id: 'jo-aqaba-city', name: 'العقبة', nameEn: 'Aqaba', country: 'الأردن', countryEn: 'Jordan', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة العقبة', governorateEn: 'Aqaba', lat: 29.5267, lng: 35.0078, timezone: 3, defaultMethod: 'Egypt' }
            ]
          }
        ]
      },

      // دولة فلسطين
      {
        id: 'ps',
        name: 'فلسطين',
        nameEn: 'Palestine',
        continent: 'asia',
        governorates: [
          {
            id: 'ps-jerusalem',
            name: 'القدس الشريف',
            nameEn: 'Jerusalem',
            cities: [
              { id: 'ps-jerusalem-city', name: 'القدس الشريف', nameEn: 'Jerusalem', country: 'فلسطين', countryEn: 'Palestine', continent: 'آسيا', continentEn: 'Asia', governorate: 'القدس الشريف', governorateEn: 'Jerusalem', lat: 31.7683, lng: 35.2137, timezone: 2, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'ps-gaza',
            name: 'قطاع غزة',
            nameEn: 'Gaza Strip',
            cities: [
              { id: 'ps-gaza-city', name: 'غزة', nameEn: 'Gaza', country: 'فلسطين', countryEn: 'Palestine', continent: 'آسيا', continentEn: 'Asia', governorate: 'قطاع غزة', governorateEn: 'Gaza Strip', lat: 31.5017, lng: 34.4668, timezone: 2, defaultMethod: 'Egypt' },
              { id: 'ps-khan-yunis', name: 'خان يونس', nameEn: 'Khan Yunis', country: 'فلسطين', countryEn: 'Palestine', continent: 'آسيا', continentEn: 'Asia', governorate: 'قطاع غزة', governorateEn: 'Gaza Strip', lat: 31.3462, lng: 34.3063, timezone: 2, defaultMethod: 'Egypt' },
              { id: 'ps-rafah', name: 'رفح', nameEn: 'Rafah', country: 'فلسطين', countryEn: 'Palestine', continent: 'آسيا', continentEn: 'Asia', governorate: 'قطاع غزة', governorateEn: 'Gaza Strip', lat: 31.2828, lng: 34.2494, timezone: 2, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'ps-west-bank',
            name: 'الضفة الغربية',
            nameEn: 'West Bank',
            cities: [
              { id: 'ps-ramallah', name: 'رام الله والبيرة', nameEn: 'Ramallah', country: 'فلسطين', countryEn: 'Palestine', continent: 'آسيا', continentEn: 'Asia', governorate: 'الضفة الغربية', governorateEn: 'West Bank', lat: 31.9038, lng: 35.2034, timezone: 2, defaultMethod: 'Egypt' },
              { id: 'ps-hebron', name: 'الخليل', nameEn: 'Hebron', country: 'فلسطين', countryEn: 'Palestine', continent: 'آسيا', continentEn: 'Asia', governorate: 'الضفة الغربية', governorateEn: 'West Bank', lat: 31.5326, lng: 35.0998, timezone: 2, defaultMethod: 'Egypt' },
              { id: 'ps-nablus', name: 'نابلس', nameEn: 'Nablus', country: 'فلسطين', countryEn: 'Palestine', continent: 'آسيا', continentEn: 'Asia', governorate: 'الضفة الغربية', governorateEn: 'West Bank', lat: 32.2222, lng: 35.2622, timezone: 2, defaultMethod: 'Egypt' },
              { id: 'ps-jenin', name: 'جنين', nameEn: 'Jenin', country: 'فلسطين', countryEn: 'Palestine', continent: 'آسيا', continentEn: 'Asia', governorate: 'الضفة الغربية', governorateEn: 'West Bank', lat: 32.4633, lng: 35.2975, timezone: 2, defaultMethod: 'Egypt' },
              { id: 'ps-bethlehem', name: 'بيت لحم', nameEn: 'Bethlehem', country: 'فلسطين', countryEn: 'Palestine', continent: 'آسيا', continentEn: 'Asia', governorate: 'الضفة الغربية', governorateEn: 'West Bank', lat: 31.7054, lng: 35.2024, timezone: 2, defaultMethod: 'Egypt' },
              { id: 'ps-tulkarm', name: 'طولكرم', nameEn: 'Tulkarm', country: 'فلسطين', countryEn: 'Palestine', continent: 'آسيا', continentEn: 'Asia', governorate: 'الضفة الغربية', governorateEn: 'West Bank', lat: 32.3150, lng: 35.0289, timezone: 2, defaultMethod: 'Egypt' },
              { id: 'ps-jericho', name: 'أريحا', nameEn: 'Jericho', country: 'فلسطين', countryEn: 'Palestine', continent: 'آسيا', continentEn: 'Asia', governorate: 'الضفة الغربية', governorateEn: 'West Bank', lat: 31.8572, lng: 35.4444, timezone: 2, defaultMethod: 'Egypt' }
            ]
          }
        ]
      },

      // الجمهورية العربية السورية
      {
        id: 'sy',
        name: 'سوريا',
        nameEn: 'Syria',
        continent: 'asia',
        governorates: [
          {
            id: 'sy-damascus',
            name: 'محافظة دمشق',
            nameEn: 'Damascus',
            cities: [
              { id: 'sy-damascus-city', name: 'دمشق', nameEn: 'Damascus', country: 'سوريا', countryEn: 'Syria', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة دمشق', governorateEn: 'Damascus', lat: 33.5138, lng: 36.2765, timezone: 3, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'sy-aleppo',
            name: 'محافظة حلب',
            nameEn: 'Aleppo',
            cities: [
              { id: 'sy-aleppo-city', name: 'حلب', nameEn: 'Aleppo', country: 'سوريا', countryEn: 'Syria', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة حلب', governorateEn: 'Aleppo', lat: 36.2021, lng: 37.1343, timezone: 3, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'sy-homs',
            name: 'محافظة حمص',
            nameEn: 'Homs',
            cities: [
              { id: 'sy-homs-city', name: 'حمص', nameEn: 'Homs', country: 'سوريا', countryEn: 'Syria', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة حمص', governorateEn: 'Homs', lat: 34.7325, lng: 36.7136, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'sy-hama', name: 'حماة', nameEn: 'Hama', country: 'سوريا', countryEn: 'Syria', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة حماة', governorateEn: 'Hama', lat: 35.1318, lng: 36.7578, timezone: 3, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'sy-latakia',
            name: 'محافظة اللاذقية',
            nameEn: 'Latakia',
            cities: [
              { id: 'sy-latakia-city', name: 'اللاذقية', nameEn: 'Latakia', country: 'سوريا', countryEn: 'Syria', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة اللاذقية', governorateEn: 'Latakia', lat: 35.5317, lng: 35.7906, timezone: 3, defaultMethod: 'Egypt' },
              { id: 'sy-deir-ezzor', name: 'دير الزور', nameEn: 'Deir ez-Zor', country: 'سوريا', countryEn: 'Syria', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة دير الزور', governorateEn: 'Deir ez-Zor', lat: 35.3359, lng: 40.1408, timezone: 3, defaultMethod: 'Egypt' }
            ]
          }
        ]
      },

      // الجمهورية اللبنانية
      {
        id: 'lb',
        name: 'لبنان',
        nameEn: 'Lebanon',
        continent: 'asia',
        governorates: [
          {
            id: 'lb-beirut',
            name: 'محافظة بيروت',
            nameEn: 'Beirut Governorate',
            cities: [
              { id: 'lb-beirut-city', name: 'بيروت', nameEn: 'Beirut', country: 'لبنان', countryEn: 'Lebanon', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة بيروت', governorateEn: 'Beirut', lat: 33.8938, lng: 35.5018, timezone: 2, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'lb-tripoli',
            name: 'محافظة الشمال (طرابلس)',
            nameEn: 'North Governorate',
            cities: [
              { id: 'lb-tripoli-city', name: 'طرابلس', nameEn: 'Tripoli', country: 'لبنان', countryEn: 'Lebanon', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة الشمال', governorateEn: 'North Governorate', lat: 34.4367, lng: 35.8497, timezone: 2, defaultMethod: 'Egypt' },
              { id: 'lb-sidon', name: 'صيدا', nameEn: 'Sidon', country: 'لبنان', countryEn: 'Lebanon', continent: 'آسيا', continentEn: 'Asia', governorate: 'محافظة الجنوب', governorateEn: 'South Governorate', lat: 33.5631, lng: 35.3689, timezone: 2, defaultMethod: 'Egypt' }
            ]
          }
        ]
      },

      // دول آسيوية وإسلامية كبرى (تركيا، ماليزيا، إندونيسيا، باكستان)
      {
        id: 'tr',
        name: 'تركيا',
        nameEn: 'Turkey',
        continent: 'asia',
        governorates: [
          {
            id: 'tr-istanbul',
            name: 'إسطنبول',
            nameEn: 'Istanbul',
            cities: [
              { id: 'tr-istanbul-city', name: 'إسطنبول', nameEn: 'Istanbul', country: 'تركيا', countryEn: 'Turkey', continent: 'آسيا', continentEn: 'Asia', governorate: 'إسطنبول', governorateEn: 'Istanbul', lat: 41.0082, lng: 28.9784, timezone: 3, defaultMethod: 'MWL' }
            ]
          },
          {
            id: 'tr-ankara',
            name: 'أنقرة',
            nameEn: 'Ankara',
            cities: [
              { id: 'tr-ankara-city', name: 'أنقرة', nameEn: 'Ankara', country: 'تركيا', countryEn: 'Turkey', continent: 'آسيا', continentEn: 'Asia', governorate: 'أنقرة', governorateEn: 'Ankara', lat: 39.9334, lng: 32.8597, timezone: 3, defaultMethod: 'MWL' }
            ]
          }
        ]
      },
      {
        id: 'my',
        name: 'ماليزيا',
        nameEn: 'Malaysia',
        continent: 'asia',
        governorates: [
          {
            id: 'my-kl',
            name: 'كوالالمبور',
            nameEn: 'Kuala Lumpur',
            cities: [
              { id: 'my-kl-city', name: 'كوالالمبور', nameEn: 'Kuala Lumpur', country: 'ماليزيا', countryEn: 'Malaysia', continent: 'آسيا', continentEn: 'Asia', governorate: 'كوالالمبور', governorateEn: 'Kuala Lumpur', lat: 3.1390, lng: 101.6869, timezone: 8, defaultMethod: 'MWL' }
            ]
          }
        ]
      },
      {
        id: 'id',
        name: 'إندونيسيا',
        nameEn: 'Indonesia',
        continent: 'asia',
        governorates: [
          {
            id: 'id-jakarta',
            name: 'جاكرتا',
            nameEn: 'Jakarta',
            cities: [
              { id: 'id-jakarta-city', name: 'جاكرتا', nameEn: 'Jakarta', country: 'إندونيسيا', countryEn: 'Indonesia', continent: 'آسيا', continentEn: 'Asia', governorate: 'جاكرتا', governorateEn: 'Jakarta', lat: -6.2088, lng: 106.8456, timezone: 7, defaultMethod: 'MWL' }
            ]
          }
        ]
      },
      {
        id: 'pk',
        name: 'باكستان',
        nameEn: 'Pakistan',
        continent: 'asia',
        governorates: [
          {
            id: 'pk-karachi',
            name: 'السند (كراتشي)',
            nameEn: 'Sindh (Karachi)',
            cities: [
              { id: 'pk-karachi-city', name: 'كراتشي', nameEn: 'Karachi', country: 'باكستان', countryEn: 'Pakistan', continent: 'آسيا', continentEn: 'Asia', governorate: 'السند', governorateEn: 'Sindh', lat: 24.8607, lng: 67.0011, timezone: 5, defaultMethod: 'Karachi' },
              { id: 'pk-islamabad-city', name: 'إسلام آباد', nameEn: 'Islamabad', country: 'باكستان', countryEn: 'Pakistan', continent: 'آسيا', continentEn: 'Asia', governorate: 'العاصمة الفيدرالية', governorateEn: 'Federal Capital', lat: 33.6844, lng: 73.0479, timezone: 5, defaultMethod: 'Karachi' }
            ]
          }
        ]
      }
    ]
  },

  // 2. قارة إفريقيا (جميع الدول العربية الإفريقية)
  {
    id: 'africa',
    name: 'إفريقيا',
    nameEn: 'Africa',
    countries: [
      // جمهورية مصر العربية (كافة المحافظات والمدن)
      {
        id: 'eg',
        name: 'مصر',
        nameEn: 'Egypt',
        continent: 'africa',
        governorates: [
          {
            id: 'eg-cairo',
            name: 'محافظة القاهرة',
            nameEn: 'Cairo Governorate',
            cities: [
              { id: 'eg-cairo-city', name: 'القاهرة', nameEn: 'Cairo', country: 'مصر', countryEn: 'Egypt', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'محافظة القاهرة', governorateEn: 'Cairo', lat: 30.0444, lng: 31.2357, timezone: 2, defaultMethod: 'Egypt' },
              { id: 'eg-helwan', name: 'حلوان', nameEn: 'Helwan', country: 'مصر', countryEn: 'Egypt', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'محافظة القاهرة', governorateEn: 'Cairo', lat: 29.8414, lng: 31.3008, timezone: 2, defaultMethod: 'Egypt' },
              { id: 'eg-new-cairo', name: 'القاهرة الجديدة', nameEn: 'New Cairo', country: 'مصر', countryEn: 'Egypt', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'محافظة القاهرة', governorateEn: 'Cairo', lat: 30.0300, lng: 31.4700, timezone: 2, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'eg-giza',
            name: 'محافظة الجيزة',
            nameEn: 'Giza Governorate',
            cities: [
              { id: 'eg-giza-city', name: 'الجيزة', nameEn: 'Giza', country: 'مصر', countryEn: 'Egypt', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'محافظة الجيزة', governorateEn: 'Giza', lat: 30.0131, lng: 31.2089, timezone: 2, defaultMethod: 'Egypt' },
              { id: 'eg-6october', name: 'مدينة السادس من أكتوبر', nameEn: '6th of October', country: 'مصر', countryEn: 'Egypt', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'محافظة الجيزة', governorateEn: 'Giza', lat: 29.9737, lng: 30.9529, timezone: 2, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'eg-alexandria',
            name: 'محافظة الإسكندرية',
            nameEn: 'Alexandria Governorate',
            cities: [
              { id: 'eg-alex-city', name: 'الإسكندرية', nameEn: 'Alexandria', country: 'مصر', countryEn: 'Egypt', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'محافظة الإسكندرية', governorateEn: 'Alexandria', lat: 31.2001, lng: 29.9187, timezone: 2, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'eg-canal',
            name: 'محافظات القناة',
            nameEn: 'Canal Governorates',
            cities: [
              { id: 'eg-portsaid', name: 'بورسعيد', nameEn: 'Port Said', country: 'مصر', countryEn: 'Egypt', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'بورسعيد', governorateEn: 'Port Said', lat: 31.2653, lng: 32.3019, timezone: 2, defaultMethod: 'Egypt' },
              { id: 'eg-suez', name: 'السويس', nameEn: 'Suez', country: 'مصر', countryEn: 'Egypt', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'السويس', governorateEn: 'Suez', lat: 29.9668, lng: 32.5498, timezone: 2, defaultMethod: 'Egypt' },
              { id: 'eg-ismailia', name: 'الإسماعيلية', nameEn: 'Ismailia', country: 'مصر', countryEn: 'Egypt', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'الإسماعيلية', governorateEn: 'Ismailia', lat: 30.5965, lng: 32.2715, timezone: 2, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'eg-delta',
            name: 'محافظات الدلتا',
            nameEn: 'Delta Governorates',
            cities: [
              { id: 'eg-mansoura', name: 'المنصورة (الدقهلية)', nameEn: 'Mansoura', country: 'مصر', countryEn: 'Egypt', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'الدقهلية', governorateEn: 'Dakahlia', lat: 31.0409, lng: 31.3785, timezone: 2, defaultMethod: 'Egypt' },
              { id: 'eg-tanta', name: 'طنطا (الغربية)', nameEn: 'Tanta', country: 'مصر', countryEn: 'Egypt', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'الغربية', governorateEn: 'Gharbia', lat: 30.7865, lng: 31.0004, timezone: 2, defaultMethod: 'Egypt' },
              { id: 'eg-zagazig', name: 'الزقازيق (الشرقية)', nameEn: 'Zagazig', country: 'مصر', countryEn: 'Egypt', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'الشرقية', governorateEn: 'Sharqia', lat: 30.5877, lng: 31.5020, timezone: 2, defaultMethod: 'Egypt' },
              { id: 'eg-damanhur', name: 'دمنهور (البحيرة)', nameEn: 'Damanhur', country: 'مصر', countryEn: 'Egypt', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'البحيرة', governorateEn: 'Beheira', lat: 31.0425, lng: 30.4703, timezone: 2, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'eg-upper',
            name: 'محافظات الصعيد',
            nameEn: 'Upper Egypt',
            cities: [
              { id: 'eg-asyut', name: 'أسيوط', nameEn: 'Asyut', country: 'مصر', countryEn: 'Egypt', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'أسيوط', governorateEn: 'Asyut', lat: 27.1809, lng: 31.1837, timezone: 2, defaultMethod: 'Egypt' },
              { id: 'eg-sohag', name: 'سوهاج', nameEn: 'Sohag', country: 'مصر', countryEn: 'Egypt', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'سوهاج', governorateEn: 'Sohag', lat: 26.5569, lng: 31.6948, timezone: 2, defaultMethod: 'Egypt' },
              { id: 'eg-luxor', name: 'الأقصر', nameEn: 'Luxor', country: 'مصر', countryEn: 'Egypt', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'الأقصر', governorateEn: 'Luxor', lat: 25.6872, lng: 32.6396, timezone: 2, defaultMethod: 'Egypt' },
              { id: 'eg-aswan', name: 'أسوان', nameEn: 'Aswan', country: 'مصر', countryEn: 'Egypt', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'أسوان', governorateEn: 'Aswan', lat: 24.0889, lng: 32.8998, timezone: 2, defaultMethod: 'Egypt' }
            ]
          }
        ]
      },

      // دولة ليبيا
      {
        id: 'ly',
        name: 'ليبيا',
        nameEn: 'Libya',
        continent: 'africa',
        governorates: [
          {
            id: 'ly-tripoli',
            name: 'طرابلس الكبرى',
            nameEn: 'Tripoli',
            cities: [
              { id: 'ly-tripoli-city', name: 'طرابلس', nameEn: 'Tripoli', country: 'ليبيا', countryEn: 'Libya', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'طرابلس', governorateEn: 'Tripoli', lat: 32.8872, lng: 13.1913, timezone: 2, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'ly-benghazi',
            name: 'بنغازي',
            nameEn: 'Benghazi',
            cities: [
              { id: 'ly-benghazi-city', name: 'بنغازي', nameEn: 'Benghazi', country: 'ليبيا', countryEn: 'Libya', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'بنغازي', governorateEn: 'Benghazi', lat: 32.1167, lng: 20.0667, timezone: 2, defaultMethod: 'Egypt' },
              { id: 'ly-misrata', name: 'مصراتة', nameEn: 'Misrata', country: 'ليبيا', countryEn: 'Libya', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'مصراتة', governorateEn: 'Misrata', lat: 32.3754, lng: 15.0925, timezone: 2, defaultMethod: 'Egypt' }
            ]
          }
        ]
      },

      // الجمهورية التونسية
      {
        id: 'tn',
        name: 'تونس',
        nameEn: 'Tunisia',
        continent: 'africa',
        governorates: [
          {
            id: 'tn-tunis',
            name: 'ولاية تونس',
            nameEn: 'Tunis',
            cities: [
              { id: 'tn-tunis-city', name: 'تونس العاصمة', nameEn: 'Tunis', country: 'تونس', countryEn: 'Tunisia', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'ولاية تونس', governorateEn: 'Tunis', lat: 36.8065, lng: 10.1815, timezone: 1, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'tn-sfax',
            name: 'ولاية صفاقس',
            nameEn: 'Sfax',
            cities: [
              { id: 'tn-sfax-city', name: 'صفاقس', nameEn: 'Sfax', country: 'تونس', countryEn: 'Tunisia', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'ولاية صفاقس', governorateEn: 'Sfax', lat: 34.7406, lng: 10.7603, timezone: 1, defaultMethod: 'Egypt' },
              { id: 'tn-sousse', name: 'سوسة', nameEn: 'Sousse', country: 'تونس', countryEn: 'Tunisia', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'ولاية سوسة', governorateEn: 'Sousse', lat: 35.8256, lng: 10.6369, timezone: 1, defaultMethod: 'Egypt' },
              { id: 'tn-kairouan', name: 'القيروان', nameEn: 'Kairouan', country: 'تونس', countryEn: 'Tunisia', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'ولاية القيروان', governorateEn: 'Kairouan', lat: 35.6781, lng: 10.0963, timezone: 1, defaultMethod: 'Egypt' }
            ]
          }
        ]
      },

      // الجمهورية الجزائرية
      {
        id: 'dz',
        name: 'الجزائر',
        nameEn: 'Algeria',
        continent: 'africa',
        governorates: [
          {
            id: 'dz-algiers',
            name: 'ولاية الجزائر',
            nameEn: 'Algiers',
            cities: [
              { id: 'dz-algiers-city', name: 'الجزائر العاصمة', nameEn: 'Algiers', country: 'الجزائر', countryEn: 'Algeria', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'ولاية الجزائر', governorateEn: 'Algiers', lat: 36.7538, lng: 3.0588, timezone: 1, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'dz-oran',
            name: 'ولاية وهران',
            nameEn: 'Oran',
            cities: [
              { id: 'dz-oran-city', name: 'وهران', nameEn: 'Oran', country: 'الجزائر', countryEn: 'Algeria', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'ولاية وهران', governorateEn: 'Oran', lat: 35.6971, lng: -0.6308, timezone: 1, defaultMethod: 'Egypt' },
              { id: 'dz-constantine', name: 'قسنطينة', nameEn: 'Constantine', country: 'الجزائر', countryEn: 'Algeria', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'ولاية قسنطينة', governorateEn: 'Constantine', lat: 36.3650, lng: 6.6147, timezone: 1, defaultMethod: 'Egypt' }
            ]
          }
        ]
      },

      // المملكة المغربية
      {
        id: 'ma',
        name: 'المغرب',
        nameEn: 'Morocco',
        continent: 'africa',
        governorates: [
          {
            id: 'ma-rabat',
            name: 'جهة الرباط سلا القنيطرة',
            nameEn: 'Rabat-Salé-Kénitra',
            cities: [
              { id: 'ma-rabat-city', name: 'الرباط', nameEn: 'Rabat', country: 'المغرب', countryEn: 'Morocco', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'الرباط', governorateEn: 'Rabat', lat: 34.0209, lng: -6.8416, timezone: 1, defaultMethod: 'Egypt' }
            ]
          },
          {
            id: 'ma-casablanca',
            name: 'جهة الدار البيضاء سطات',
            nameEn: 'Casablanca-Settat',
            cities: [
              { id: 'ma-casa-city', name: 'الدار البيضاء', nameEn: 'Casablanca', country: 'المغرب', countryEn: 'Morocco', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'الدار البيضاء', governorateEn: 'Casablanca', lat: 33.5731, lng: -7.5898, timezone: 1, defaultMethod: 'Egypt' },
              { id: 'ma-marrakech', name: 'مراكش', nameEn: 'Marrakech', country: 'المغرب', countryEn: 'Morocco', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'مراكش آسفي', governorateEn: 'Marrakech-Safi', lat: 31.6295, lng: -7.9811, timezone: 1, defaultMethod: 'Egypt' },
              { id: 'ma-fes', name: 'فاس', nameEn: 'Fes', country: 'المغرب', countryEn: 'Morocco', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'فاس مكناس', governorateEn: 'Fes-Meknes', lat: 34.0333, lng: -5.0000, timezone: 1, defaultMethod: 'Egypt' },
              { id: 'ma-tangier', name: 'طنجة', nameEn: 'Tangier', country: 'المغرب', countryEn: 'Morocco', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'طنجة تطوان الحسيمة', governorateEn: 'Tangier-Tetouan-Al Hoceima', lat: 35.7595, lng: -5.8340, timezone: 1, defaultMethod: 'Egypt' }
            ]
          }
        ]
      },

      // جمهورية السودان
      {
        id: 'sd',
        name: 'السودان',
        nameEn: 'Sudan',
        continent: 'africa',
        governorates: [
          {
            id: 'sd-khartoum',
            name: 'ولاية الخرطوم',
            nameEn: 'Khartoum State',
            cities: [
              { id: 'sd-khartoum-city', name: 'الخرطوم', nameEn: 'Khartoum', country: 'السودان', countryEn: 'Sudan', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'ولاية الخرطوم', governorateEn: 'Khartoum State', lat: 15.5007, lng: 32.5599, timezone: 2, defaultMethod: 'Egypt' },
              { id: 'sd-omdurman', name: 'أم درمان', nameEn: 'Omdurman', country: 'السودان', countryEn: 'Sudan', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'ولاية الخرطوم', governorateEn: 'Khartoum State', lat: 15.6500, lng: 32.4833, timezone: 2, defaultMethod: 'Egypt' },
              { id: 'sd-portsudan', name: 'بورتسودان', nameEn: 'Port Sudan', country: 'السودان', countryEn: 'Sudan', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'ولاية البحر الأحمر', governorateEn: 'Red Sea State', lat: 19.6175, lng: 37.2164, timezone: 2, defaultMethod: 'Egypt' }
            ]
          }
        ]
      },

      // موريتانيا، الصومال، جيبوتي، جزر القمر
      {
        id: 'mr',
        name: 'موريتانيا',
        nameEn: 'Mauritania',
        continent: 'africa',
        governorates: [
          {
            id: 'mr-nouakchott',
            name: 'نواكشوط',
            nameEn: 'Nouakchott',
            cities: [
              { id: 'mr-nouakchott-city', name: 'نواكشوط', nameEn: 'Nouakchott', country: 'موريتانيا', countryEn: 'Mauritania', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'نواكشوط', governorateEn: 'Nouakchott', lat: 18.0735, lng: -15.9582, timezone: 0, defaultMethod: 'Egypt' }
            ]
          }
        ]
      },
      {
        id: 'so',
        name: 'الصومال',
        nameEn: 'Somalia',
        continent: 'africa',
        governorates: [
          {
            id: 'so-mogadishu',
            name: 'بنادر (مقديشو)',
            nameEn: 'Banaadir (Mogadishu)',
            cities: [
              { id: 'so-mogadishu-city', name: 'مقديشو', nameEn: 'Mogadishu', country: 'الصومال', countryEn: 'Somalia', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'بنادر', governorateEn: 'Banaadir', lat: 2.0469, lng: 45.3182, timezone: 3, defaultMethod: 'Egypt' }
            ]
          }
        ]
      },
      {
        id: 'dj',
        name: 'جيبوتي',
        nameEn: 'Djibouti',
        continent: 'africa',
        governorates: [
          {
            id: 'dj-capital',
            name: 'مدينة جيبوتي',
            nameEn: 'Djibouti City',
            cities: [
              { id: 'dj-city', name: 'جيبوتي', nameEn: 'Djibouti', country: 'جيبوتي', countryEn: 'Djibouti', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'مدينة جيبوتي', governorateEn: 'Djibouti City', lat: 11.5880, lng: 43.1450, timezone: 3, defaultMethod: 'Egypt' }
            ]
          }
        ]
      },
      {
        id: 'km',
        name: 'جزر القمر',
        nameEn: 'Comoros',
        continent: 'africa',
        governorates: [
          {
            id: 'km-moroni',
            name: 'القمر الكبرى (موروني)',
            nameEn: 'Grande Comore (Moroni)',
            cities: [
              { id: 'km-moroni-city', name: 'موروني', nameEn: 'Moroni', country: 'جزر القمر', countryEn: 'Comoros', continent: 'إفريقيا', continentEn: 'Africa', governorate: 'القمر الكبرى', governorateEn: 'Grande Comore', lat: -11.7022, lng: 43.2551, timezone: 3, defaultMethod: 'Egypt' }
            ]
          }
        ]
      }
    ]
  },

  // 3. قارة أوروبا
  {
    id: 'europe',
    name: 'أوروبا',
    nameEn: 'Europe',
    countries: [
      {
        id: 'gb',
        name: 'المملكة المتحدة',
        nameEn: 'United Kingdom',
        continent: 'europe',
        governorates: [
          {
            id: 'gb-england',
            name: 'إنجلترا (لندن)',
            nameEn: 'England',
            cities: [
              { id: 'gb-london', name: 'لندن', nameEn: 'London', country: 'المملكة المتحدة', countryEn: 'United Kingdom', continent: 'أوروبا', continentEn: 'Europe', governorate: 'إنجلترا', governorateEn: 'England', lat: 51.5074, lng: -0.1278, timezone: 0, defaultMethod: 'MWL' },
              { id: 'gb-birmingham', name: 'برمنغهام', nameEn: 'Birmingham', country: 'المملكة المتحدة', countryEn: 'United Kingdom', continent: 'أوروبا', continentEn: 'Europe', governorate: 'إنجلترا', governorateEn: 'England', lat: 52.4862, lng: -1.8904, timezone: 0, defaultMethod: 'MWL' },
              { id: 'gb-manchester', name: 'مانشستر', nameEn: 'Manchester', country: 'المملكة المتحدة', countryEn: 'United Kingdom', continent: 'أوروبا', continentEn: 'Europe', governorate: 'إنجلترا', governorateEn: 'England', lat: 53.4808, lng: -2.2426, timezone: 0, defaultMethod: 'MWL' }
            ]
          }
        ]
      },
      {
        id: 'fr',
        name: 'فرنسا',
        nameEn: 'France',
        continent: 'europe',
        governorates: [
          {
            id: 'fr-idf',
            name: 'إيل دو فرانس (باريس)',
            nameEn: 'Île-de-France',
            cities: [
              { id: 'fr-paris', name: 'باريس', nameEn: 'Paris', country: 'فرنسا', countryEn: 'France', continent: 'أوروبا', continentEn: 'Europe', governorate: 'إيل دو فرانس', governorateEn: 'Île-de-France', lat: 48.8566, lng: 2.3522, timezone: 1, defaultMethod: 'MWL' },
              { id: 'fr-marseille', name: 'مارسيليا', nameEn: 'Marseille', country: 'فرنسا', countryEn: 'France', continent: 'أوروبا', continentEn: 'Europe', governorate: 'بروفنس ألب كوت دازور', governorateEn: 'Provence-Alpes-Côte d\'Azur', lat: 43.2965, lng: 5.3698, timezone: 1, defaultMethod: 'MWL' },
              { id: 'fr-lyon', name: 'ليون', nameEn: 'Lyon', country: 'فرنسا', countryEn: 'France', continent: 'أوروبا', continentEn: 'Europe', governorate: 'أوفيرن-رون ألب', governorateEn: 'Auvergne-Rhône-Alpes', lat: 45.7640, lng: 4.8357, timezone: 1, defaultMethod: 'MWL' }
            ]
          }
        ]
      },
      {
        id: 'de',
        name: 'ألمانيا',
        nameEn: 'Germany',
        continent: 'europe',
        governorates: [
          {
            id: 'de-berlin',
            name: 'برلين',
            nameEn: 'Berlin',
            cities: [
              { id: 'de-berlin-city', name: 'برلين', nameEn: 'Berlin', country: 'ألمانيا', countryEn: 'Germany', continent: 'أوروبا', continentEn: 'Europe', governorate: 'برلين', governorateEn: 'Berlin', lat: 52.5200, lng: 13.4050, timezone: 1, defaultMethod: 'MWL' },
              { id: 'de-frankfurt', name: 'فرانكفورت', nameEn: 'Frankfurt', country: 'ألمانيا', countryEn: 'Germany', continent: 'أوروبا', continentEn: 'Europe', governorate: 'هسن', governorateEn: 'Hesse', lat: 50.1109, lng: 8.6821, timezone: 1, defaultMethod: 'MWL' },
              { id: 'de-munich', name: 'ميونخ', nameEn: 'Munich', country: 'ألمانيا', countryEn: 'Germany', continent: 'أوروبا', continentEn: 'Europe', governorate: 'بافاريا', governorateEn: 'Bavaria', lat: 48.1351, lng: 11.5820, timezone: 1, defaultMethod: 'MWL' }
            ]
          }
        ]
      }
    ]
  },

  // 4. قارة أمريكا الشمالية
  {
    id: 'north-america',
    name: 'أمريكا الشمالية',
    nameEn: 'North America',
    countries: [
      {
        id: 'us',
        name: 'الولايات المتحدة الأمريكية',
        nameEn: 'United States',
        continent: 'north-america',
        governorates: [
          {
            id: 'us-ny',
            name: 'ولاية نيويورك',
            nameEn: 'New York',
            cities: [
              { id: 'us-nyc', name: 'نيويورك', nameEn: 'New York City', country: 'الولايات المتحدة الأمريكية', countryEn: 'United States', continent: 'أمريكا الشمالية', continentEn: 'North America', governorate: 'ولاية نيويورك', governorateEn: 'New York', lat: 40.7128, lng: -74.0060, timezone: -5, defaultMethod: 'ISNA' }
            ]
          },
          {
            id: 'us-ca',
            name: 'ولاية كاليفورنيا',
            nameEn: 'California',
            cities: [
              { id: 'us-los-angeles', name: 'لوس أنجلوس', nameEn: 'Los Angeles', country: 'الولايات المتحدة الأمريكية', countryEn: 'United States', continent: 'أمريكا الشمالية', continentEn: 'North America', governorate: 'ولاية كاليفورنيا', governorateEn: 'California', lat: 34.0522, lng: -118.2437, timezone: -8, defaultMethod: 'ISNA' },
              { id: 'us-san-francisco', name: 'سان فرانسيسكو', nameEn: 'San Francisco', country: 'الولايات المتحدة الأمريكية', countryEn: 'United States', continent: 'أمريكا الشمالية', continentEn: 'North America', governorate: 'ولاية كاليفورنيا', governorateEn: 'California', lat: 37.7749, lng: -122.4194, timezone: -8, defaultMethod: 'ISNA' }
            ]
          },
          {
            id: 'us-il',
            name: 'ولاية إلينوي (شيكاغو)',
            nameEn: 'Illinois',
            cities: [
              { id: 'us-chicago', name: 'شيكاغو', nameEn: 'Chicago', country: 'الولايات المتحدة الأمريكية', countryEn: 'United States', continent: 'أمريكا الشمالية', continentEn: 'North America', governorate: 'ولاية إلينوي', governorateEn: 'Illinois', lat: 41.8781, lng: -87.6298, timezone: -6, defaultMethod: 'ISNA' },
              { id: 'us-houston', name: 'هيوستن (تكساس)', nameEn: 'Houston', country: 'الولايات المتحدة الأمريكية', countryEn: 'United States', continent: 'أمريكا الشمالية', continentEn: 'North America', governorate: 'تكساس', governorateEn: 'Texas', lat: 29.7604, lng: -95.3698, timezone: -6, defaultMethod: 'ISNA' }
            ]
          }
        ]
      },
      {
        id: 'ca',
        name: 'كندا',
        nameEn: 'Canada',
        continent: 'north-america',
        governorates: [
          {
            id: 'ca-on',
            name: 'أونتاريو (تورونتو)',
            nameEn: 'Ontario',
            cities: [
              { id: 'ca-toronto', name: 'تورونتو', nameEn: 'Toronto', country: 'كندا', countryEn: 'Canada', continent: 'أمريكا الشمالية', continentEn: 'North America', governorate: 'أونتاريو', governorateEn: 'Ontario', lat: 43.6532, lng: -79.3832, timezone: -5, defaultMethod: 'ISNA' },
              { id: 'ca-ottawa', name: 'أوتاوا', nameEn: 'Ottawa', country: 'كندا', countryEn: 'Canada', continent: 'أمريكا الشمالية', continentEn: 'North America', governorate: 'أونتاريو', governorateEn: 'Ontario', lat: 45.4215, lng: -75.6972, timezone: -5, defaultMethod: 'ISNA' }
            ]
          },
          {
            id: 'ca-qc',
            name: 'كيبيك (مونتريال)',
            nameEn: 'Quebec',
            cities: [
              { id: 'ca-montreal', name: 'مونتريال', nameEn: 'Montreal', country: 'كندا', countryEn: 'Canada', continent: 'أمريكا الشمالية', continentEn: 'North America', governorate: 'كيبيك', governorateEn: 'Quebec', lat: 45.5017, lng: -73.5673, timezone: -5, defaultMethod: 'ISNA' }
            ]
          }
        ]
      }
    ]
  },

  // 5. قارة أوقيانوسيا وأستراليا
  {
    id: 'oceania',
    name: 'أوقيانوسيا وأستراليا',
    nameEn: 'Oceania & Australia',
    countries: [
      {
        id: 'au',
        name: 'أستراليا',
        nameEn: 'Australia',
        continent: 'oceania',
        governorates: [
          {
            id: 'au-nsw',
            name: 'نيوساوث ويلز (سيدني)',
            nameEn: 'New South Wales',
            cities: [
              { id: 'au-sydney', name: 'سيدني', nameEn: 'Sydney', country: 'أستراليا', countryEn: 'Australia', continent: 'أوقيانوسيا', continentEn: 'Oceania', governorate: 'نيوساوث ويلز', governorateEn: 'New South Wales', lat: -33.8688, lng: 151.2093, timezone: 10, defaultMethod: 'MWL' },
              { id: 'au-melbourne', name: 'ملبورن', nameEn: 'Melbourne', country: 'أستراليا', countryEn: 'Australia', continent: 'أوقيانوسيا', continentEn: 'Oceania', governorate: 'فيكتوريا', governorateEn: 'Victoria', lat: -37.8136, lng: 144.9631, timezone: 10, defaultMethod: 'MWL' }
            ]
          }
        ]
      }
    ]
  }
];

/**
 * Flattened fast-lookup list of all locations across the database (preserved for backward compatibility)
 */
export const ALL_CITIES_FLAT: CityLocation[] = CONTINENTS_DATA.flatMap(c => 
  c.countries.flatMap(country => 
    country.governorates.flatMap(gov => gov.cities)
  )
);

/**
 * Sub-districts & urban boroughs that belong under a unified main city (e.g. Baghdad districts)
 */
const UNIFIED_SUB_DISTRICT_IDS = new Set<string>([
  'iq-karkh',
  'iq-rusafa',
  'iq-kadhimiya',
  'iq-adhamiyah',
  'iq-sadr-city',
  'iq-mahmoudiyah',
  'iq-abu-ghraib',
  'iq-madain',
  'iq-taji',
  'iq-tarmiyah'
]);

/**
 * Detect whether a database entry is a granular neighborhood, street, or sub-district
 */
export function isNeighborhoodOrSubArea(city: CityLocation): boolean {
  if (UNIFIED_SUB_DISTRICT_IDS.has(city.id)) return true;
  if (
    city.name.includes(' - ') ||
    city.name.includes('حي ') ||
    city.name.includes('شارع ')
  ) {
    return true;
  }
  return false;
}

/**
 * Clean main city display name (removes "(المركز)", "(Center)", and neighborhood suffixes)
 */
export function cleanMainCityName(rawName: string): string {
  if (!rawName) return '';
  let name = rawName.trim();
  // Strip legacy "موقعي الحالي (...)" wrapper
  const gpsWrapMatch = name.match(/^موقعي الحالي\s*\((.+)\)$/);
  if (gpsWrapMatch) {
    name = gpsWrapMatch[1].trim();
  }
  // Strip neighborhood suffix after " - "
  if (name.includes(' - ')) {
    name = name.split(' - ')[0].trim();
  }
  // Strip "(المركز)" and "(Center)"
  name = name
    .replace(/\s*\(المركز\)\s*/g, '')
    .replace(/\s*\(Center\)\s*/gi, '')
    .replace(/\s*\([^)]*\)\s*/g, '')
    .trim();
  return name || rawName.trim();
}

/**
 * Clean deduplicated list of MAIN CITIES & GOVERNORATES ONLY
 * Excludes all neighborhoods, streets, and sub-districts so choosing a main city
 * (such as «الرمادي» or «بغداد») covers the entire city and all of its areas.
 */
export const MAIN_CITIES_LIST: CityLocation[] = (() => {
  const seen = new Set<string>();
  const result: CityLocation[] = [];

  for (const city of ALL_CITIES_FLAT) {
    if (isNeighborhoodOrSubArea(city)) continue;
    const cleanName = cleanMainCityName(city.name);
    const cleanNameEn = cleanMainCityName(city.nameEn);
    const dedupeKey = `${city.countryEn.toLowerCase()}::${cleanName}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    result.push({
      ...city,
      name: cleanName,
      nameEn: cleanNameEn || city.nameEn
    });
  }

  return result;
})();

/**
 * Initial Default City: بغداد (Baghdad, Iraq) — clean main city name
 */
export const DEFAULT_APP_CITY: CityLocation =
  MAIN_CITIES_LIST.find(c => c.id === 'iq-baghdad-center') ||
  MAIN_CITIES_LIST[0] ||
  ALL_CITIES_FLAT[0];

/**
 * Normalize any saved or raw CityLocation (including legacy neighborhoods or GPS labels)
 * into a clean main city representation.
 */
export function normalizeToMainCity(city: CityLocation): CityLocation {
  if (!city) return DEFAULT_APP_CITY;

  // If it was a Baghdad sub-district, roll up to unified Baghdad
  if (UNIFIED_SUB_DISTRICT_IDS.has(city.id)) {
    const baghdad = MAIN_CITIES_LIST.find(c => c.id === 'iq-baghdad-center');
    if (baghdad) return baghdad;
  }

  const cleanedName = cleanMainCityName(city.name);
  const cleanedNameEn = cleanMainCityName(city.nameEn);

  // Preserve GeoNames city selections verbatim (including admin2, countryCode, and IANA tz)
  if (city.id.startsWith('gn-')) {
    return { ...city };
  }

  // If it's a GPS-detected location, keep exact coordinates, IANA timezone, countryCode,
  // and nearest-city metadata for astronomical accuracy & honest UI labeling.
  if (city.id.startsWith('gps-')) {
    if (city.tzIana && city.countryCode && city.nearestCityName) {
      return {
        ...city,
        selectionMethod: 'gps'
      };
    }
    const nearestMain = findNearestMainCity(city.lat, city.lng);
    return {
      ...nearestMain,
      ...city,
      id: city.id,
      lat: city.lat,
      lng: city.lng,
      timezone: city.timezone,
      selectionMethod: 'gps'
    };
  }

  // Match clean main city in MAIN_CITIES_LIST
  const exactMain = MAIN_CITIES_LIST.find(
    c =>
      c.id === city.id ||
      (c.name === cleanedName && c.country === city.country)
  );
  if (exactMain) return { ...exactMain, ...city, id: exactMain.id, name: exactMain.name, nameEn: exactMain.nameEn };

  return {
    ...city,
    name: cleanedName || city.name,
    nameEn: cleanedNameEn || city.nameEn
  };
}

/**
 * Finds the nearest MAIN CITY in MAIN_CITIES_LIST to the given coordinates.
 * Never returns neighborhoods, streets, or sub-areas.
 */
export function findNearestMainCity(lat: number, lng: number): CityLocation {
  let nearest = DEFAULT_APP_CITY;
  let minDistanceSq = Infinity;
  for (const city of MAIN_CITIES_LIST) {
    const dLat = city.lat - lat;
    const dLng = (city.lng - lng) * Math.cos((lat * Math.PI) / 180);
    const distSq = dLat * dLat + dLng * dLng;
    if (distSq < minDistanceSq) {
      minDistanceSq = distSq;
      nearest = city;
    }
  }
  return nearest;
}

/**
 * Finds the nearest city to the given coordinates (resolves strictly to main cities)
 */
export function findNearestCity(lat: number, lng: number): CityLocation {
  return findNearestMainCity(lat, lng);
}

/**
 * Builds a CityLocation object for GPS detected coordinates with nearest main city fallback
 */
export function buildGpsCityLocation(lat: number, lng: number, timezone?: number): CityLocation {
  const nearest = findNearestMainCity(lat, lng);
  const tz = typeof timezone === 'number' && !Number.isNaN(timezone) ? timezone : nearest.timezone;
  return {
    ...nearest,
    id: `gps-${lat.toFixed(4)}-${lng.toFixed(4)}`,
    lat,
    lng,
    timezone: tz,
    selectionMethod: 'gps'
  };
}

/**
 * Validates whether a value is a valid CityLocation persisted in storage
 */
export function isValidSavedCity(val: unknown): val is CityLocation {
  if (!val || typeof val !== 'object') return false;
  const c = val as Partial<CityLocation>;
  return (
    typeof c.id === 'string' &&
    typeof c.name === 'string' &&
    typeof c.lat === 'number' &&
    !Number.isNaN(c.lat) &&
    typeof c.lng === 'number' &&
    !Number.isNaN(c.lng) &&
    typeof c.timezone === 'number' &&
    !Number.isNaN(c.timezone)
  );
}

