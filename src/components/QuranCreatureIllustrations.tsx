import React, { useId } from 'react';
import {
  CreatureMotionKind,
  QuranCreatureCategoryId,
  QuranCreatureItem
} from '../data/quranCreaturesWorldData';

/**
 * Bespoke Faceless 3D-Shaded Educational Illustrations for «عالم المخلوقات في القرآن».
 *
 * STRICT ARTISTIC COMPLIANCE:
 * - Zero eyes, zero noses, zero mouths, zero facial expressions on ANY animal, insect, bird, plant, or human figure.
 * - No human hands or legs on animals.
 * - Soft volumetric 3D clay/paper-craft shading with warm specular light and gentle ground shadows.
 * - Clean natural silhouettes tailored for calm children's Quranic education.
 */

interface CreatureIllustrationProps {
  artKey: string;
  motionKind?: CreatureMotionKind;
  isAnimating?: boolean;
  className?: string;
}

export const Creature3DIllustration: React.FC<CreatureIllustrationProps> = ({
  artKey,
  motionKind = 'walk-bob',
  isAnimating = false,
  className = 'w-full h-full'
}) => {
  const uid = useId().replace(/:/g, '');
  const animClass = isAnimating ? `qc-anim-${motionKind}` : '';

  const renderArtwork = () => {
    switch (artKey) {
      // =======================================================================
      // 1. ANIMALS — 100% Faceless Natural 3D Clay Silhouettes
      // =======================================================================
      case 'camel':
        return (
          <g>
            <ellipse cx="100" cy="166" rx="64" ry="11" fill="#8C6B48" opacity="0.22" />
            {/* Far legs */}
            <path d="M68 118 L64 160" stroke={`url(#${uid}-sandDark)`} strokeWidth="10" strokeLinecap="round" />
            <path d="M126 118 L130 160" stroke={`url(#${uid}-sandDark)`} strokeWidth="10" strokeLinecap="round" />
            {/* Tail */}
            <path d="M52 102 Q36 114 40 132" stroke={`url(#${uid}-sandDark)`} strokeWidth="6" strokeLinecap="round" fill="none" />
            {/* Main body + iconic hump */}
            <path
              d="M52 110 C50 86 64 78 76 76 C84 54 106 50 118 74 C132 76 142 90 140 112 C138 128 118 134 94 134 C68 134 54 126 52 110 Z"
              fill={`url(#${uid}-sand)`}
            />
            {/* Soft 3D top highlight on hump */}
            <path
              d="M84 68 C94 58 106 60 112 72"
              stroke="#FFF4E0"
              strokeWidth="4.5"
              strokeLinecap="round"
              fill="none"
              opacity="0.55"
            />
            {/* Curved graceful neck & faceless head */}
            <path
              d="M128 108 C144 106 148 82 150 64 C151 54 162 50 172 54 C178 57 178 67 170 70 C163 73 158 72 155 78 C151 94 148 116 132 124 Z"
              fill={`url(#${uid}-sand)`}
            />
            {/* Small rounded ear silhouette only — NO eyes, NO nose, NO mouth */}
            <ellipse cx="151" cy="54" rx="4.5" ry="6.5" transform="rotate(-18 151 54)" fill={`url(#${uid}-sandDark)`} />
            {/* Near legs with wide desert pads */}
            <path d="M78 122 L76 162" stroke={`url(#${uid}-sand)`} strokeWidth="11" strokeLinecap="round" />
            <path d="M116 122 L119 162" stroke={`url(#${uid}-sand)`} strokeWidth="11" strokeLinecap="round" />
            <ellipse cx="76" cy="164" rx="8" ry="4" fill={`url(#${uid}-sandDark)`} />
            <ellipse cx="119" cy="164" rx="8" ry="4" fill={`url(#${uid}-sandDark)`} />
          </g>
        );

      case 'cow':
        return (
          <g>
            <ellipse cx="100" cy="166" rx="64" ry="11" fill="#7D6233" opacity="0.2" />
            {/* Far legs */}
            <path d="M62 122 L60 160" stroke="#B68B40" strokeWidth="10" strokeLinecap="round" />
            <path d="M124 122 L126 160" stroke="#B68B40" strokeWidth="10" strokeLinecap="round" />
            {/* Tail */}
            <path d="M46 98 Q32 114 38 134" stroke="#C59849" strokeWidth="5.5" strokeLinecap="round" fill="none" />
            <ellipse cx="39" cy="137" rx="5" ry="7" fill="#9A722E" />
            {/* Bright golden-yellow cow body (بقرة صفراء فاقع لونها) */}
            <rect x="46" y="76" width="94" height="56" rx="26" fill={`url(#${uid}-gold)`} />
            {/* Subtle soft warm patch */}
            <ellipse cx="86" cy="96" rx="18" ry="13" fill="#E3BA58" opacity="0.55" />
            {/* 3D top specular highlight */}
            <path d="M64 84 Q92 78 120 84" stroke="#FFF9E6" strokeWidth="4.5" strokeLinecap="round" fill="none" opacity="0.6" />
            {/* Neck & faceless head */}
            <path
              d="M128 84 C144 74 166 76 172 92 C176 104 168 118 154 118 C142 118 134 112 126 106 Z"
              fill={`url(#${uid}-gold)`}
            />
            {/* Smooth curved horns & ears only — ZERO facial features */}
            <path d="M144 77 Q138 60 148 56" stroke="#EADCC4" strokeWidth="5.5" strokeLinecap="round" fill="none" />
            <path d="M156 77 Q164 60 156 55" stroke="#EADCC4" strokeWidth="5.5" strokeLinecap="round" fill="none" />
            <ellipse cx="137" cy="84" rx="7" ry="4" transform="rotate(-25 137 84)" fill="#D2A24C" />
            {/* Near legs */}
            <path d="M72 124 L70 162" stroke={`url(#${uid}-gold)`} strokeWidth="11" strokeLinecap="round" />
            <path d="M114 124 L116 162" stroke={`url(#${uid}-gold)`} strokeWidth="11" strokeLinecap="round" />
            <rect x="64" y="158" width="12" height="7" rx="3" fill="#6F5122" />
            <rect x="110" y="158" width="12" height="7" rx="3" fill="#6F5122" />
          </g>
        );

      case 'sheep':
        return (
          <g>
            <ellipse cx="100" cy="166" rx="58" ry="10" fill="#6C6458" opacity="0.2" />
            {/* Legs */}
            <path d="M72 128 L70 160" stroke="#7B6B5A" strokeWidth="9" strokeLinecap="round" />
            <path d="M88 130 L88 162" stroke="#968470" strokeWidth="9.5" strokeLinecap="round" />
            <path d="M112 130 L112 162" stroke="#968470" strokeWidth="9.5" strokeLinecap="round" />
            <path d="M126 128 L128 160" stroke="#7B6B5A" strokeWidth="9" strokeLinecap="round" />
            {/* Fluffy sculpted 3D wool cloud body */}
            <g fill={`url(#${uid}-wool)`}>
              <circle cx="64" cy="106" r="22" />
              <circle cx="84" cy="88" r="25" />
              <circle cx="110" cy="88" r="24" />
              <circle cx="128" cy="106" r="22" />
              <circle cx="106" cy="118" r="23" />
              <circle cx="80" cy="118" r="22" />
            </g>
            {/* Soft wool specular curve */}
            <path d="M74 74 Q96 66 116 74" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" fill="none" opacity="0.7" />
            {/* Smooth faceless warm taupe head silhouette & floppy ear — ZERO eyes/nose/mouth */}
            <ellipse cx="148" cy="100" rx="18" ry="15" transform="rotate(14 148 100)" fill={`url(#${uid}-taupe)`} />
            <ellipse cx="136" cy="104" rx="9" ry="5" transform="rotate(-35 136 104)" fill="#7A6A58" />
            <circle cx="136" cy="88" r="9" fill={`url(#${uid}-wool)`} />
          </g>
        );

      case 'elephant':
        return (
          <g>
            <ellipse cx="100" cy="168" rx="66" ry="11" fill="#52606C" opacity="0.22" />
            {/* Far thick legs */}
            <rect x="54" y="122" width="18" height="40" rx="9" fill="#6F808F" />
            <rect x="110" y="122" width="18" height="40" rx="9" fill="#6F808F" />
            {/* Tail */}
            <path d="M44 106 Q32 122 36 138" stroke="#6F808F" strokeWidth="5" strokeLinecap="round" fill="none" />
            {/* Rounded massive 3D body */}
            <ellipse cx="92" cy="102" rx="52" ry="38" fill={`url(#${uid}-slate)`} />
            {/* Faceless head & sweeping trunk */}
            <circle cx="136" cy="88" r="26" fill={`url(#${uid}-slate)`} />
            <path
              d="M156 92 C170 96 174 118 164 134 C159 141 149 140 150 132 C151 126 158 124 156 114 C154 106 146 104 144 102 Z"
              fill={`url(#${uid}-slate)`}
            />
            {/* Smooth ivory tusk */}
            <path d="M148 105 Q162 114 170 107" stroke="#F6EFE2" strokeWidth="6" strokeLinecap="round" fill="none" />
            {/* Large sculpted 3D ear */}
            <ellipse cx="118" cy="90" rx="18" ry="25" transform="rotate(-12 118 90)" fill={`url(#${uid}-slateLight)`} />
            {/* Top 3D light sheen */}
            <path d="M68 74 Q94 64 122 72" stroke="#E4EEF5" strokeWidth="4.5" strokeLinecap="round" fill="none" opacity="0.55" />
            {/* Near sturdy legs */}
            <rect x="66" y="124" width="20" height="42" rx="9" fill={`url(#${uid}-slate)`} />
            <rect x="118" y="124" width="20" height="42" rx="9" fill={`url(#${uid}-slate)`} />
          </g>
        );

      case 'dog':
        return (
          <g>
            <ellipse cx="100" cy="166" rx="58" ry="10" fill="#7D5E42" opacity="0.2" />
            {/* Gentle resting/standing silhouette inspired by «باسط ذراعيه» */}
            <path d="M48 124 Q34 110 42 98" stroke="#A67C52" strokeWidth="8" strokeLinecap="round" fill="none" />
            {/* Back haunch */}
            <ellipse cx="74" cy="134" rx="30" ry="22" fill={`url(#${uid}-caramel)`} />
            {/* Torso */}
            <path d="M62 122 C74 100 112 98 128 118 C134 132 124 148 104 150 L68 150 Z" fill={`url(#${uid}-caramel)`} />
            {/* Extended front paws (باسط ذراعيه) */}
            <rect x="112" y="142" width="52" height="14" rx="7" fill={`url(#${uid}-caramel)`} />
            <rect x="104" y="148" width="48" height="13" rx="6.5" fill="#9E734A" />
            {/* Neck & smooth faceless head silhouette — ZERO eyes/nose/mouth */}
            <path d="M114 114 C118 92 132 76 150 80 C164 83 166 96 156 102 C146 108 136 110 130 122 Z" fill={`url(#${uid}-caramel)`} />
            {/* Floppy ear silhouette */}
            <ellipse cx="128" cy="94" rx="8" ry="15" transform="rotate(16 128 94)" fill="#8B623D" />
            <path d="M78 108 Q100 100 118 108" stroke="#F8E7D2" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.5" />
          </g>
        );

      case 'donkey':
        return (
          <g>
            <ellipse cx="100" cy="166" rx="58" ry="10" fill="#5D5A56" opacity="0.2" />
            {/* Far legs */}
            <path d="M66 124 L64 160" stroke="#6E6A66" strokeWidth="9" strokeLinecap="round" />
            <path d="M122 124 L124 160" stroke="#6E6A66" strokeWidth="9" strokeLinecap="round" />
            {/* Tail */}
            <path d="M48 104 Q34 118 38 138" stroke="#6E6A66" strokeWidth="5" strokeLinecap="round" fill="none" />
            {/* Body */}
            <rect x="50" y="84" width="84" height="46" rx="22" fill={`url(#${uid}-stone)`} />
            {/* Soft belly light */}
            <ellipse cx="92" cy="122" rx="28" ry="8" fill="#DFDBD4" opacity="0.65" />
            {/* Neck & faceless head */}
            <path d="M118 92 L140 66 C148 58 164 62 168 74 C170 82 162 90 152 90 L132 108 Z" fill={`url(#${uid}-stone)`} />
            {/* Distinctive long donkey ears — NO eyes, NO face */}
            <ellipse cx="139" cy="46" rx="5.5" ry="18" transform="rotate(-14 139 46)" fill={`url(#${uid}-stone)`} />
            <ellipse cx="149" cy="48" rx="5.5" ry="17" transform="rotate(8 149 48)" fill="#7A7671" />
            {/* Near legs */}
            <path d="M76 126 L74 162" stroke={`url(#${uid}-stone)`} strokeWidth="10" strokeLinecap="round" />
            <path d="M114 126 L116 162" stroke={`url(#${uid}-stone)`} strokeWidth="10" strokeLinecap="round" />
            <path d="M68 92 Q92 86 116 92" stroke="#F4F1EC" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.5" />
          </g>
        );

      case 'horse':
        return (
          <g>
            <ellipse cx="100" cy="168" rx="64" ry="10" fill="#6B4428" opacity="0.22" />
            {/* Far legs */}
            <path d="M64 118 L56 162" stroke="#7A4829" strokeWidth="8.5" strokeLinecap="round" />
            <path d="M124 118 L132 162" stroke="#7A4829" strokeWidth="8.5" strokeLinecap="round" />
            {/* Flowing 3D tail */}
            <path d="M48 94 C28 98 22 122 30 142 C38 134 42 120 48 112 Z" fill="#5A331C" />
            {/* Sleek body */}
            <ellipse cx="92" cy="102" rx="46" ry="24" fill={`url(#${uid}-chestnut)`} />
            {/* Flowing mane */}
            <path d="M118 82 C122 64 132 52 144 48 C138 62 134 74 128 86 Z" fill="#5A331C" />
            {/* Arched graceful neck & faceless horse head */}
            <path d="M120 96 C126 70 138 50 150 48 C160 48 172 60 172 70 C172 78 162 80 152 76 L136 106 Z" fill={`url(#${uid}-chestnut)`} />
            {/* Pointed ear silhouette */}
            <path d="M144 50 L148 36 L154 49 Z" fill="#8C5430" />
            {/* Top sheen */}
            <path d="M66 86 Q94 78 118 86" stroke="#F2D4B8" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.5" />
            {/* Near agile legs */}
            <path d="M74 118 L70 163" stroke={`url(#${uid}-chestnut)`} strokeWidth="9.5" strokeLinecap="round" />
            <path d="M114 118 L120 163" stroke={`url(#${uid}-chestnut)`} strokeWidth="9.5" strokeLinecap="round" />
          </g>
        );

      case 'wolf':
        return (
          <g>
            <ellipse cx="100" cy="166" rx="60" ry="10" fill="#49535C" opacity="0.22" />
            {/* Far legs */}
            <path d="M68 124 L64 160" stroke="#5A646E" strokeWidth="8.5" strokeLinecap="round" />
            <path d="M122 124 L126 160" stroke="#5A646E" strokeWidth="8.5" strokeLinecap="round" />
            {/* Bushy tail */}
            <path d="M52 108 C32 114 24 134 36 144 C48 142 54 128 58 118 Z" fill={`url(#${uid}-wolfGrey)`} />
            {/* Body */}
            <path d="M54 112 C56 90 82 84 112 88 C132 90 138 104 134 118 C126 130 90 132 62 126 Z" fill={`url(#${uid}-wolfGrey)`} />
            {/* Soft neck ruff */}
            <path d="M116 88 C130 82 142 94 138 114 C126 122 116 116 116 88 Z" fill="#C9D0D6" opacity="0.7" />
            {/* Faceless wolf head silhouette with pointed ears — ZERO eyes/mouth */}
            <path d="M126 92 C132 74 148 72 162 80 L174 88 C174 96 164 100 152 100 L134 108 Z" fill={`url(#${uid}-wolfGrey)`} />
            <path d="M134 78 L138 60 L146 76 Z" fill="#636E79" />
            <path d="M144 76 L151 60 L155 77 Z" fill="#7D8995" />
            {/* Near legs */}
            <path d="M78 124 L76 162" stroke={`url(#${uid}-wolfGrey)`} strokeWidth="9.5" strokeLinecap="round" />
            <path d="M114 124 L118 162" stroke={`url(#${uid}-wolfGrey)`} strokeWidth="9.5" strokeLinecap="round" />
          </g>
        );

      case 'monkey':
        return (
          <g>
            <ellipse cx="100" cy="166" rx="52" ry="10" fill="#6E4E35" opacity="0.2" />
            {/* Curled natural tail */}
            <path
              d="M66 136 C40 136 32 104 48 92 C60 84 68 96 60 104"
              stroke={`url(#${uid}-cocoa)`}
              strokeWidth="8"
              strokeLinecap="round"
              fill="none"
            />
            {/* Seated natural silhouette (no human clothes, no facial features) */}
            <ellipse cx="102" cy="126" rx="28" ry="30" fill={`url(#${uid}-cocoa)`} />
            <ellipse cx="104" cy="128" rx="16" ry="20" fill="#D9B796" opacity="0.75" />
            {/* Natural lower limbs & upper limbs resting softly */}
            <ellipse cx="82" cy="154" rx="14" ry="8" fill="#7A563A" />
            <ellipse cx="122" cy="154" rx="14" ry="8" fill="#7A563A" />
            <path d="M84 114 Q72 132 82 146" stroke={`url(#${uid}-cocoa)`} strokeWidth="10" strokeLinecap="round" fill="none" />
            <path d="M120 114 Q132 132 122 146" stroke={`url(#${uid}-cocoa)`} strokeWidth="10" strokeLinecap="round" fill="none" />
            {/* Rounded ears + completely blank faceless head — ZERO eyes/nose/mouth */}
            <circle cx="78" cy="80" r="10" fill="#8A6142" />
            <circle cx="126" cy="80" r="10" fill="#8A6142" />
            <circle cx="102" cy="78" r="24" fill={`url(#${uid}-cocoa)`} />
            <path d="M88 64 Q102 56 116 64" stroke="#E5C8A8" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.45" />
          </g>
        );

      case 'lion':
        return (
          <g>
            <ellipse cx="100" cy="166" rx="62" ry="10" fill="#7D5828" opacity="0.22" />
            {/* Far legs */}
            <path d="M64 124 L62 160" stroke="#B6833C" strokeWidth="10" strokeLinecap="round" />
            <path d="M122 124 L124 160" stroke="#B6833C" strokeWidth="10" strokeLinecap="round" />
            {/* Tufted tail */}
            <path d="M46 108 Q30 118 36 136" stroke="#C59145" strokeWidth="6" strokeLinecap="round" fill="none" />
            <ellipse cx="37" cy="139" rx="6" ry="8" fill="#8B5624" />
            {/* Golden body */}
            <rect x="48" y="88" width="84" height="44" rx="22" fill={`url(#${uid}-gold)`} />
            {/* Sculpted layered mane silhouette */}
            <circle cx="132" cy="88" r="32" fill={`url(#${uid}-mane)`} />
            {/* Blank smooth faceless lion head disc — ZERO eyes/nose/mouth */}
            <circle cx="137" cy="88" r="20" fill={`url(#${uid}-gold)`} />
            <circle cx="122" cy="66" r="7" fill="#C99242" />
            <circle cx="148" cy="66" r="7" fill="#C99242" />
            {/* Near legs */}
            <path d="M74 126 L72 162" stroke={`url(#${uid}-gold)`} strokeWidth="11" strokeLinecap="round" />
            <path d="M114 126 L116 162" stroke={`url(#${uid}-gold)`} strokeWidth="11" strokeLinecap="round" />
          </g>
        );

      // =======================================================================
      // 2. INSECTS — 100% Faceless Natural 3D Silhouettes
      // =======================================================================
      case 'bee':
        return (
          <g>
            <ellipse cx="100" cy="164" rx="44" ry="8" fill="#8A6D22" opacity="0.18" />
            {/* Translucent layered 3D wings */}
            <ellipse cx="86" cy="70" rx="22" ry="30" transform="rotate(-24 86 70)" fill={`url(#${uid}-wing)`} opacity="0.88" />
            <ellipse cx="114" cy="70" rx="22" ry="30" transform="rotate(24 114 70)" fill={`url(#${uid}-wing)`} opacity="0.88" />
            {/* Plump striped 3D bee body */}
            <ellipse cx="100" cy="108" rx="44" ry="29" fill={`url(#${uid}-gold)`} />
            {/* Clean dark natural stripes */}
            <path d="M84 81 Q78 108 84 135" stroke="#45341E" strokeWidth="10" strokeLinecap="round" fill="none" />
            <path d="M104 79 Q98 108 104 137" stroke="#45341E" strokeWidth="10" strokeLinecap="round" fill="none" />
            <path d="M122 84 Q118 108 122 132" stroke="#45341E" strokeWidth="8" strokeLinecap="round" fill="none" />
            {/* Smooth faceless head capsule + antennae only — ZERO eyes/smile */}
            <circle cx="142" cy="106" r="16" fill="#4E3B23" />
            <path d="M148 92 Q158 76 168 78" stroke="#4E3B23" strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M154 98 Q166 86 174 92" stroke="#4E3B23" strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M74 94 Q100 84 126 92" stroke="#FFF9E6" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.5" />
          </g>
        );

      case 'ant':
        return (
          <g>
            <ellipse cx="100" cy="162" rx="56" ry="8" fill="#6C3C24" opacity="0.18" />
            {/* 6 natural thin curved legs */}
            <g stroke="#6D3B24" strokeWidth="4.5" strokeLinecap="round" fill="none">
              <path d="M78 118 L60 144 L50 152" />
              <path d="M98 118 L92 146 L86 154" />
              <path d="M118 116 L124 146 L132 154" />
              <path d="M86 114 L74 136 L68 144" />
              <path d="M106 114 L110 138 L116 146" />
              <path d="M124 112 L138 136 L146 144" />
            </g>
            {/* 3 smooth 3D anatomical segments: abdomen, thorax, blank faceless head */}
            <ellipse cx="64" cy="108" rx="24" ry="18" transform="rotate(-14 64 108)" fill={`url(#${uid}-antBrown)`} />
            <ellipse cx="102" cy="106" rx="16" ry="13" fill={`url(#${uid}-antBrown)`} />
            <ellipse cx="132" cy="96" rx="16" ry="14" transform="rotate(14 132 96)" fill={`url(#${uid}-antBrown)`} />
            {/* Curved antennae only — ZERO eyes/face */}
            <path d="M142 86 Q156 68 168 74" stroke="#6D3B24" strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M146 92 Q162 80 172 88" stroke="#6D3B24" strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M52 100 Q64 92 76 98" stroke="#EBCBB5" strokeWidth="3.5" strokeLinecap="round" fill="none" opacity="0.5" />
          </g>
        );

      case 'spider':
        return (
          <g>
            {/* Delicate geometric web backdrop */}
            <g stroke="#9DA8B2" strokeWidth="1.8" opacity="0.45" fill="none">
              <line x1="100" y1="24" x2="100" y2="176" />
              <line x1="24" y1="100" x2="176" y2="100" />
              <line x1="46" y1="46" x2="154" y2="154" />
              <line x1="154" y1="46" x2="46" y2="154" />
              <circle cx="100" cy="100" r="30" />
              <circle cx="100" cy="100" r="56" />
              <circle cx="100" cy="100" r="76" />
            </g>
            {/* 8 symmetric arched legs */}
            <g stroke="#524A45" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none">
              <path d="M84 96 L56 70 L42 86" />
              <path d="M82 104 L48 96 L36 116" />
              <path d="M84 112 L52 124 L46 146" />
              <path d="M90 120 L70 144 L72 162" />
              <path d="M116 96 L144 70 L158 86" />
              <path d="M118 104 L152 96 L164 116" />
              <path d="M116 112 L148 124 L154 146" />
              <path d="M110 120 L130 144 L128 162" />
            </g>
            {/* Smooth 3D segmented spider body — ZERO eyes/face */}
            <ellipse cx="100" cy="88" rx="18" ry="20" fill={`url(#${uid}-charcoal)`} />
            <circle cx="100" cy="116" r="13" fill={`url(#${uid}-charcoal)`} />
            <path d="M92 78 Q100 72 108 78" stroke="#CFCBC6" strokeWidth="3.5" strokeLinecap="round" fill="none" opacity="0.45" />
          </g>
        );

      case 'mosquito':
        return (
          <g>
            <ellipse cx="100" cy="166" rx="42" ry="7" fill="#5D6B73" opacity="0.16" />
            {/* Slender long legs */}
            <g stroke="#59646C" strokeWidth="3.5" strokeLinecap="round" fill="none">
              <path d="M84 108 L56 128 L42 152" />
              <path d="M98 110 L86 138 L78 158" />
              <path d="M112 108 L126 138 L138 156" />
            </g>
            {/* Slender translucent wings */}
            <ellipse cx="88" cy="78" rx="34" ry="11" transform="rotate(-28 88 78)" fill={`url(#${uid}-wing)`} opacity="0.85" />
            <ellipse cx="104" cy="74" rx="32" ry="10" transform="rotate(-12 104 74)" fill={`url(#${uid}-wing)`} opacity="0.72" />
            {/* Slender segmented body + fine proboscis — ZERO eyes */}
            <ellipse cx="76" cy="108" rx="28" ry="9" transform="rotate(-12 76 108)" fill={`url(#${uid}-slate)`} />
            <ellipse cx="110" cy="98" rx="14" ry="11" fill={`url(#${uid}-slate)`} />
            <circle cx="128" cy="96" r="8" fill="#4E5B65" />
            <path d="M135 98 L164 110" stroke="#4E5B65" strokeWidth="3" strokeLinecap="round" />
          </g>
        );

      case 'fly':
        return (
          <g>
            <ellipse cx="100" cy="162" rx="44" ry="8" fill="#4A5560" opacity="0.18" />
            {/* Twin rounded translucent wings */}
            <ellipse cx="76" cy="76" rx="24" ry="30" transform="rotate(-34 76 76)" fill={`url(#${uid}-wing)`} opacity="0.88" />
            <ellipse cx="124" cy="76" rx="24" ry="30" transform="rotate(34 124 76)" fill={`url(#${uid}-wing)`} opacity="0.88" />
            {/* Compact 3D metallic-slate body — ZERO eyes/face */}
            <ellipse cx="100" cy="116" rx="26" ry="30" fill={`url(#${uid}-charcoal)`} />
            <circle cx="100" cy="82" r="15" fill="#4A525A" />
            <path d="M88 108 Q100 100 112 108" stroke="#CBD5E1" strokeWidth="3.5" strokeLinecap="round" fill="none" opacity="0.5" />
          </g>
        );

      case 'locust':
        return (
          <g>
            <ellipse cx="100" cy="164" rx="58" ry="8" fill="#4D7040" opacity="0.2" />
            {/* Long folded jumping hind leg */}
            <path d="M88 110 L68 76 L46 146" stroke="#5A8344" strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            {/* Front legs */}
            <path d="M126 116 L136 146" stroke="#5A8344" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M114 118 L116 148" stroke="#5A8344" strokeWidth="4.5" strokeLinecap="round" />
            {/* Sleek elongated green body & wing shield */}
            <path d="M44 108 C64 90 114 88 144 100 C150 110 134 122 106 122 C76 122 52 118 44 108 Z" fill={`url(#${uid}-leaf)`} />
            {/* Smooth faceless head & antennae — ZERO eyes */}
            <ellipse cx="148" cy="100" rx="14" ry="12" transform="rotate(15 148 100)" fill="#4D763A" />
            <path d="M156 90 Q170 76 178 80" stroke="#4D763A" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            <path d="M158 96 Q172 86 180 92" stroke="#4D763A" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          </g>
        );

      case 'louse':
        return (
          <g>
            <ellipse cx="100" cy="162" rx="42" ry="8" fill="#8C7458" opacity="0.18" />
            {/* Tiny 6 symmetric curved legs */}
            <g stroke="#8F7356" strokeWidth="4" strokeLinecap="round" fill="none">
              <path d="M76 86 L56 76" />
              <path d="M72 104 L50 104" />
              <path d="M76 122 L56 132" />
              <path d="M124 86 L144 76" />
              <path d="M128 104 L150 104" />
              <path d="M124 122 L144 132" />
            </g>
            {/* Clean tiny oval segmented silhouette — ZERO eyes/face */}
            <ellipse cx="100" cy="116" rx="26" ry="34" fill={`url(#${uid}-sand)`} />
            <ellipse cx="100" cy="76" rx="14" ry="15" fill={`url(#${uid}-sandDark)`} />
            <path d="M84 108 Q100 114 116 108" stroke="#9C7F5E" strokeWidth="2.8" fill="none" opacity="0.55" />
            <path d="M82 122 Q100 128 118 122" stroke="#9C7F5E" strokeWidth="2.8" fill="none" opacity="0.55" />
            <path d="M94 64 L88 52" stroke="#8F7356" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M106 64 L112 52" stroke="#8F7356" strokeWidth="3.5" strokeLinecap="round" />
          </g>
        );

      case 'moth':
        return (
          <g>
            <ellipse cx="100" cy="166" rx="46" ry="8" fill="#8A6E4E" opacity="0.18" />
            {/* Graceful symmetric upper & lower 3D wings */}
            <path d="M100 94 C72 48 28 58 34 94 C38 116 68 118 96 108 Z" fill={`url(#${uid}-amberWing)`} />
            <path d="M100 94 C128 48 172 58 166 94 C162 116 132 118 104 108 Z" fill={`url(#${uid}-amberWing)`} />
            <path d="M98 108 C64 112 46 134 62 148 C78 158 94 140 98 118 Z" fill={`url(#${uid}-sand)`} />
            <path d="M102 108 C136 112 154 134 138 148 C122 158 106 140 102 118 Z" fill={`url(#${uid}-sand)`} />
            {/* Soft geometric wing accents */}
            <circle cx="62" cy="86" r="9" fill="#FFF4DE" opacity="0.55" />
            <circle cx="138" cy="86" r="9" fill="#FFF4DE" opacity="0.55" />
            {/* Smooth central body + feathered antennae — ZERO eyes */}
            <ellipse cx="100" cy="106" rx="9" ry="30" fill="#6E5338" />
            <path d="M96 76 Q84 58 76 62" stroke="#6E5338" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            <path d="M104 76 Q116 58 124 62" stroke="#6E5338" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          </g>
        );

      // =======================================================================
      // 3. PLANTS & TREES — 100% Pure Botanical 3D Clay Sculptures
      // =======================================================================
      case 'palm-grove':
        return (
          <g>
            <ellipse cx="100" cy="168" rx="64" ry="10" fill="#5A7858" opacity="0.22" />
            {/* Soft oasis mound */}
            <path d="M44 166 Q100 144 156 166 Z" fill={`url(#${uid}-leafLight)`} />
            {/* Left palm trunk */}
            <path d="M74 160 Q68 124 76 86" stroke={`url(#${uid}-trunk)`} strokeWidth="11" strokeLinecap="round" fill="none" />
            {/* Right taller palm trunk */}
            <path d="M126 160 Q134 116 122 72" stroke={`url(#${uid}-trunk)`} strokeWidth="13" strokeLinecap="round" fill="none" />
            {/* Left fronds */}
            <g fill={`url(#${uid}-leaf)`}>
              <path d="M76 86 Q44 76 36 96 Q58 92 76 92 Z" />
              <path d="M76 86 Q50 58 68 54 Q76 70 80 86 Z" />
              <path d="M76 86 Q104 66 108 86 Q90 88 76 92 Z" />
            </g>
            {/* Right fronds */}
            <g fill={`url(#${uid}-leaf)`}>
              <path d="M122 72 Q86 58 78 82 Q102 78 122 78 Z" />
              <path d="M122 72 Q104 38 126 38 Q128 56 126 72 Z" />
              <path d="M122 72 Q158 52 168 78 Q144 74 124 78 Z" />
              <path d="M122 72 Q154 78 160 100 Q138 88 122 80 Z" />
            </g>
          </g>
        );

      case 'olive':
        return (
          <g>
            <ellipse cx="100" cy="166" rx="50" ry="8" fill="#4E6E4A" opacity="0.18" />
            {/* Branch */}
            <path d="M42 142 Q96 112 156 64" stroke={`url(#${uid}-trunk)`} strokeWidth="7" strokeLinecap="round" fill="none" />
            {/* Silvery-green olive leaves */}
            <ellipse cx="68" cy="108" rx="22" ry="9" transform="rotate(-38 68 108)" fill={`url(#${uid}-oliveLeaf)`} />
            <ellipse cx="102" cy="86" rx="24" ry="9.5" transform="rotate(-32 102 86)" fill={`url(#${uid}-oliveLeaf)`} />
            <ellipse cx="136" cy="64" rx="20" ry="8.5" transform="rotate(-24 136 64)" fill={`url(#${uid}-oliveLeaf)`} />
            <ellipse cx="122" cy="114" rx="22" ry="9" transform="rotate(18 122 114)" fill={`url(#${uid}-oliveLeaf)`} />
            {/* Plump 3D olives */}
            <ellipse cx="86" cy="134" rx="14" ry="18" transform="rotate(12 86 134)" fill={`url(#${uid}-oliveFruit)`} />
            <ellipse cx="114" cy="128" rx="13" ry="17" transform="rotate(-10 114 128)" fill={`url(#${uid}-oliveDark)`} />
            <ellipse cx="82" cy="128" rx="4" ry="7" fill="#E8F3DC" opacity="0.55" />
            <ellipse cx="110" cy="122" rx="3.5" ry="6" fill="#D5CFE4" opacity="0.45" />
          </g>
        );

      case 'fig':
        return (
          <g>
            <ellipse cx="100" cy="166" rx="54" ry="9" fill="#5F3C5A" opacity="0.2" />
            {/* Leaf behind */}
            <path d="M56 96 C38 72 64 46 86 68 C94 52 118 54 114 82 Z" fill={`url(#${uid}-leaf)`} />
            {/* Whole 3D teardrop fig */}
            <path d="M84 68 C88 68 92 78 100 92 C116 112 116 148 84 156 C52 148 52 112 68 92 C76 78 80 68 84 68 Z" fill={`url(#${uid}-figPurple)`} />
            {/* Halved fig showing warm ruby interior */}
            <path d="M126 84 C146 98 152 132 134 150 C118 160 100 154 98 134 C96 114 110 92 126 84 Z" fill={`url(#${uid}-figPurple)`} />
            <path d="M126 92 C140 104 144 130 132 144 C118 152 106 146 104 130 C104 114 114 98 126 92 Z" fill="#F2DEC6" />
            <ellipse cx="123" cy="126" rx="13" ry="16" fill="#C95965" />
            <path d="M68 112 Q64 128 72 140" stroke="#E8D4EA" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.45" />
          </g>
        );

      case 'grape':
        return (
          <g>
            <ellipse cx="100" cy="168" rx="44" ry="8" fill="#5A3E6B" opacity="0.2" />
            {/* Vine stem & curled tendril */}
            <path d="M100 38 L100 62" stroke="#6E5238" strokeWidth="6" strokeLinecap="round" />
            <path d="M102 48 C122 38 134 46 128 58 C124 64 116 62 118 56" stroke="#5A8B57" strokeWidth="4" strokeLinecap="round" fill="none" />
            {/* Broad grape leaf */}
            <path d="M98 52 C74 36 52 50 58 72 C74 78 90 70 98 58 Z" fill={`url(#${uid}-leaf)`} />
            {/* Lush 3D cluster of grapes */}
            <g fill={`url(#${uid}-grape)`}>
              <circle cx="80" cy="78" r="15" />
              <circle cx="102" cy="78" r="15" />
              <circle cx="122" cy="80" r="15" />
              <circle cx="74" cy="100" r="15" />
              <circle cx="96" cy="100" r="15" />
              <circle cx="118" cy="102" r="15" />
              <circle cx="84" cy="122" r="15" />
              <circle cx="106" cy="122" r="15" />
              <circle cx="96" cy="142" r="14" />
            </g>
            {/* Subtle 3D highlights on grapes */}
            <g fill="#E9DCF5" opacity="0.5">
              <circle cx="75" cy="73" r="4" />
              <circle cx="97" cy="73" r="4" />
              <circle cx="91" cy="95" r="4" />
              <circle cx="80" cy="117" r="4" />
              <circle cx="92" cy="137" r="3.5" />
            </g>
          </g>
        );

      case 'pomegranate':
        return (
          <g>
            <ellipse cx="100" cy="166" rx="52" ry="9" fill="#8C343A" opacity="0.22" />
            {/* Leaf */}
            <ellipse cx="134" cy="64" rx="20" ry="10" transform="rotate(-32 134 64)" fill={`url(#${uid}-leaf)`} />
            {/* Crown calyx */}
            <path d="M84 56 L90 42 L100 50 L110 42 L116 56 Z" fill={`url(#${uid}-ruby)`} />
            {/* Plump 3D pomegranate sphere */}
            <circle cx="100" cy="106" r="50" fill={`url(#${uid}-ruby)`} />
            {/* Open jewel window showing ruby arils */}
            <path d="M104 94 C122 92 136 106 134 124 C122 138 104 136 98 122 Z" fill="#F8E7D0" />
            <g fill="#B32836">
              <circle cx="112" cy="106" r="5.5" />
              <circle cx="123" cy="108" r="5.5" />
              <circle cx="108" cy="118" r="5.5" />
              <circle cx="119" cy="120" r="5.5" />
              <circle cx="114" cy="128" r="5" />
            </g>
            <path d="M68 86 Q62 108 72 128" stroke="#F8D2D4" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.45" />
          </g>
        );

      case 'date-palm':
        return (
          <g>
            <ellipse cx="100" cy="168" rx="56" ry="9" fill="#6F5334" opacity="0.2" />
            {/* Tall textured palm trunk */}
            <path d="M98 164 Q94 122 100 72" stroke={`url(#${uid}-trunk)`} strokeWidth="16" strokeLinecap="round" fill="none" />
            {/* Hanging golden-amber clusters of fresh dates (رطب) */}
            <g fill={`url(#${uid}-gold)`}>
              <ellipse cx="82" cy="96" rx="10" ry="14" />
              <ellipse cx="118" cy="96" rx="10" ry="14" />
              <ellipse cx="86" cy="104" rx="7" ry="10" fill="#B56B2A" />
              <ellipse cx="114" cy="104" rx="7" ry="10" fill="#B56B2A" />
            </g>
            {/* Graceful overarching palm fronds */}
            <g fill={`url(#${uid}-leaf)`}>
              <path d="M100 70 Q56 54 38 86 Q70 76 100 78 Z" />
              <path d="M100 70 Q66 36 86 32 Q98 50 100 70 Z" />
              <path d="M100 70 Q134 36 114 32 Q102 50 100 70 Z" />
              <path d="M100 70 Q144 54 162 86 Q130 76 100 78 Z" />
              <path d="M100 74 Q54 78 46 106 Q74 90 100 80 Z" />
              <path d="M100 74 Q146 78 154 106 Q126 90 100 80 Z" />
            </g>
          </g>
        );

      case 'crops':
        return (
          <g>
            <ellipse cx="100" cy="166" rx="60" ry="9" fill="#6D7A42" opacity="0.2" />
            {/* Soil strip */}
            <path d="M44 164 Q100 150 156 164 Z" fill={`url(#${uid}-trunk)`} />
            {/* Green shoots */}
            <path d="M74 158 Q64 116 56 84" stroke="#4D8A56" strokeWidth="5.5" strokeLinecap="round" fill="none" />
            <path d="M100 158 L100 70" stroke="#4D8A56" strokeWidth="6" strokeLinecap="round" />
            <path d="M126 158 Q136 116 144 84" stroke="#4D8A56" strokeWidth="5.5" strokeLinecap="round" fill="none" />
            {/* Golden wheat ears */}
            <g fill={`url(#${uid}-gold)`}>
              <ellipse cx="100" cy="60" rx="10" ry="18" />
              <ellipse cx="92" cy="78" rx="8" ry="14" transform="rotate(-18 92 78)" />
              <ellipse cx="108" cy="78" rx="8" ry="14" transform="rotate(18 108 78)" />
              <ellipse cx="56" cy="76" rx="9" ry="16" transform="rotate(-16 56 76)" />
              <ellipse cx="144" cy="76" rx="9" ry="16" transform="rotate(16 144 76)" />
            </g>
            {/* Leaves */}
            <path d="M100 132 Q72 118 66 134 Q86 138 100 138 Z" fill={`url(#${uid}-leaf)`} />
            <path d="M100 132 Q128 118 134 134 Q114 138 100 138 Z" fill={`url(#${uid}-leaf)`} />
          </g>
        );

      case 'gourd':
        return (
          <g>
            <ellipse cx="100" cy="166" rx="60" ry="10" fill="#8C5928" opacity="0.2" />
            {/* Broad shading leaves behind */}
            <ellipse cx="64" cy="90" rx="28" ry="18" transform="rotate(-24 64 90)" fill={`url(#${uid}-leaf)`} />
            <ellipse cx="136" cy="92" rx="26" ry="16" transform="rotate(24 136 92)" fill={`url(#${uid}-leaf)`} />
            {/* Stem */}
            <path d="M100 72 Q104 54 114 52" stroke="#4D7844" strokeWidth="8" strokeLinecap="round" fill="none" />
            {/* Plump 3D ribbed gourd / pumpkin */}
            <ellipse cx="72" cy="122" rx="26" ry="34" fill="#D57D38" />
            <ellipse cx="128" cy="122" rx="26" ry="34" fill="#D57D38" />
            <ellipse cx="100" cy="122" rx="28" ry="38" fill={`url(#${uid}-pumpkin)`} />
            <path d="M88 94 Q82 122 88 148" stroke="#FCE2C2" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.5" />
          </g>
        );

      case 'sidr':
        return (
          <g>
            <ellipse cx="100" cy="168" rx="56" ry="9" fill="#3B6348" opacity="0.22" />
            {/* Tree trunk */}
            <path d="M94 164 L96 112 L106 112 L108 164 Z" fill={`url(#${uid}-trunk)`} />
            {/* Lush smooth thornless Sidr canopy (سدر مخضود) */}
            <g fill={`url(#${uid}-leaf)`}>
              <circle cx="72" cy="92" r="28" />
              <circle cx="128" cy="92" r="28" />
              <circle cx="100" cy="68" r="32" />
              <circle cx="100" cy="98" r="30" />
            </g>
            {/* Tiny golden Sidr fruits (النبق) */}
            <g fill={`url(#${uid}-gold)`}>
              <circle cx="76" cy="88" r="5" />
              <circle cx="104" cy="70" r="5" />
              <circle cx="122" cy="94" r="5" />
              <circle cx="92" cy="102" r="5" />
            </g>
            <path d="M78 54 Q100 44 122 54" stroke="#DDF2E3" strokeWidth="4.5" strokeLinecap="round" fill="none" opacity="0.5" />
          </g>
        );

      // =======================================================================
      // 4. HUMAN BODY & ORGANS — 100% Faceless Educational 3D Diagrams
      // =======================================================================
      case 'heart':
        return (
          <g>
            {/* Calm concentric serenity rings */}
            <circle cx="100" cy="100" r="68" fill="#E07C76" opacity="0.1" />
            <circle cx="100" cy="100" r="54" fill="#E07C76" opacity="0.12" />
            <ellipse cx="100" cy="166" rx="40" ry="8" fill="#9A4B47" opacity="0.18" />
            {/* Sculpted 3D warm terracotta-ruby heart */}
            <path
              d="M100 150 C62 124 44 100 44 76 C44 56 60 44 78 44 C90 44 96 52 100 60 C104 52 110 44 122 44 C140 44 156 56 156 76 C156 100 138 124 100 150 Z"
              fill={`url(#${uid}-ruby)`}
            />
            <path d="M62 74 C62 62 72 56 80 58" stroke="#FCDADA" strokeWidth="5.5" strokeLinecap="round" fill="none" opacity="0.55" />
          </g>
        );

      case 'eye':
        return (
          <g>
            {/* Pure educational optical-sight lens diagram (ZERO cartoon eye or facial features) */}
            <circle cx="100" cy="100" r="66" fill="#5889A8" opacity="0.1" />
            <circle cx="100" cy="100" r="46" fill="none" stroke="#78A5C2" strokeWidth="3.5" strokeDasharray="6 6" opacity="0.7" />
            {/* Curved optical lens representing the blessing of vision & light */}
            <path
              d="M78 58 C108 72 108 128 78 142 C60 124 60 76 78 58 Z"
              fill={`url(#${uid}-ocean)`}
              opacity="0.9"
            />
            <path
              d="M84 66 C100 80 100 120 84 134"
              stroke="#E8F4FA"
              strokeWidth="4.5"
              strokeLinecap="round"
              fill="none"
              opacity="0.7"
            />
            {/* Incoming gentle golden light rays converging smoothly */}
            <path d="M158 72 L106 88" stroke={`url(#${uid}-gold)`} strokeWidth="5.5" strokeLinecap="round" />
            <path d="M164 100 L110 100" stroke={`url(#${uid}-gold)`} strokeWidth="5.5" strokeLinecap="round" />
            <path d="M158 128 L106 112" stroke={`url(#${uid}-gold)`} strokeWidth="5.5" strokeLinecap="round" />
            {/* Soft focal glow */}
            <circle cx="52" cy="100" r="10" fill={`url(#${uid}-gold)`} opacity="0.85" />
          </g>
        );

      case 'ear':
        return (
          <g>
            {/* Acoustic waves + clean sculpted outer ear diagram */}
            <path d="M46 78 Q34 100 46 122" stroke="#5889A8" strokeWidth="4.5" strokeLinecap="round" fill="none" opacity="0.65" />
            <path d="M60 86 Q52 100 60 114" stroke="#5889A8" strokeWidth="4.5" strokeLinecap="round" fill="none" opacity="0.85" />
            <path
              d="M92 66 C92 46 124 42 138 62 C150 80 144 110 130 126 C122 136 120 150 108 152 C96 154 90 144 92 134"
              fill={`url(#${uid}-claySkin)`}
              stroke="#B88966"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M104 76 C106 64 124 64 128 78 C132 92 122 106 112 112 C108 114 106 122 112 124"
              stroke="#A37352"
              strokeWidth="4.5"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        );

      case 'tongue':
        return (
          <g>
            {/* Clean speech-wave + anatomical tongue diagram (no cartoon face/lips) */}
            <circle cx="100" cy="100" r="66" fill="#C97474" opacity="0.09" />
            <path
              d="M66 64 C66 56 134 56 134 64 L132 116 C130 142 116 154 100 154 C84 154 70 142 68 116 Z"
              fill={`url(#${uid}-coral)`}
            />
            <path d="M100 66 L100 124" stroke="#A64E4E" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
            {/* Sound wave arcs showing speech blessing */}
            <path d="M44 84 Q34 100 44 116" stroke="#456F8C" strokeWidth="4.5" strokeLinecap="round" fill="none" opacity="0.7" />
            <path d="M156 84 Q166 100 156 116" stroke="#456F8C" strokeWidth="4.5" strokeLinecap="round" fill="none" opacity="0.7" />
          </g>
        );

      case 'hand':
        return (
          <g>
            <ellipse cx="100" cy="170" rx="42" ry="7" fill="#8C674A" opacity="0.18" />
            {/* Sculpted 3D open palm & 5 fingers */}
            <g fill={`url(#${uid}-claySkin)`}>
              <rect x="74" y="94" width="54" height="58" rx="22" />
              <rect x="72" y="46" width="12" height="56" rx="6" />
              <rect x="88" y="38" width="12" height="62" rx="6" />
              <rect x="104" y="42" width="12" height="60" rx="6" />
              <rect x="119" y="54" width="11" height="50" rx="5.5" />
              <rect x="52" y="92" width="13" height="38" rx="6.5" transform="rotate(-32 58 110)" />
            </g>
            <path d="M84 116 Q100 110 116 116" stroke="#FFF2E6" strokeWidth="3.5" strokeLinecap="round" fill="none" opacity="0.55" />
          </g>
        );

      case 'face':
        return (
          <g>
            {/* STRICTLY FACELESS clean smooth head-front orientation silhouette — ZERO eyes/nose/mouth */}
            <circle cx="100" cy="100" r="68" fill="#5889A8" opacity="0.1" />
            <circle cx="100" cy="100" r="54" stroke="#5889A8" strokeWidth="3" strokeDasharray="6 6" fill="none" opacity="0.45" />
            {/* Blank smooth shoulders & blank oval head silhouette */}
            <path d="M62 162 C66 138 134 138 138 162 Z" fill={`url(#${uid}-ocean)`} opacity="0.85" />
            <ellipse cx="100" cy="96" rx="34" ry="42" fill={`url(#${uid}-claySkin)`} />
            {/* Soft 3D side light crescent only — ZERO facial features */}
            <path d="M82 70 Q74 94 82 118" stroke="#FFF4EA" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.5" />
          </g>
        );

      case 'head':
        return (
          <g>
            {/* STRICTLY FACELESS smooth head crown silhouette with calm radiance arcs */}
            <path d="M62 166 C68 142 132 142 138 166 Z" fill={`url(#${uid}-ocean)`} opacity="0.8" />
            <ellipse cx="100" cy="102" rx="34" ry="40" fill={`url(#${uid}-claySkin)`} />
            {/* Highlighted crown/top-of-head area */}
            <path d="M68 92 C70 64 130 64 132 92 C116 82 84 82 68 92 Z" fill={`url(#${uid}-ocean)`} opacity="0.82" />
            <path d="M74 52 Q100 36 126 52" stroke="#5889A8" strokeWidth="4.5" strokeLinecap="round" fill="none" opacity="0.7" />
            <path d="M84 42 Q100 32 116 42" stroke="#78A5C2" strokeWidth="3.5" strokeLinecap="round" fill="none" opacity="0.6" />
          </g>
        );

      case 'skin':
        return (
          <g>
            {/* Clean 3D layered protective skin cross-section */}
            <ellipse cx="100" cy="164" rx="58" ry="9" fill="#8C674A" opacity="0.18" />
            <rect x="40" y="114" width="120" height="30" rx="14" fill="#D59E7B" />
            <rect x="40" y="92" width="120" height="28" rx="14" fill="#E3B391" />
            <rect x="40" y="70" width="120" height="28" rx="14" fill={`url(#${uid}-claySkin)`} />
            {/* Protective shield highlight arcs */}
            <path d="M62 80 L138 80" stroke="#FFF6EE" strokeWidth="4" strokeLinecap="round" opacity="0.65" />
            <path d="M76 52 Q100 40 124 52" stroke="#4D8A70" strokeWidth="4.5" strokeLinecap="round" fill="none" opacity="0.7" />
          </g>
        );

      case 'fingers':
        return (
          <g>
            {/* Clean 3D fingertip + unique concentric fingerprint arcs («بنان») */}
            <circle cx="100" cy="100" r="66" fill="#5889A8" opacity="0.09" />
            <rect x="64" y="42" width="72" height="118" rx="36" fill={`url(#${uid}-claySkin)`} />
            <g stroke="#8E6244" strokeWidth="3.2" strokeLinecap="round" fill="none" opacity="0.72">
              <path d="M84 96 C84 74 116 74 116 96 C116 112 108 124 100 128" />
              <path d="M92 96 C92 84 108 84 108 96 C108 106 102 114 96 118" />
              <path d="M76 98 C76 64 124 64 124 98 C124 118 116 134 106 138" />
              <path d="M100 94 L100 104" />
            </g>
          </g>
        );

      case 'forehead':
        return (
          <g>
            {/* STRICTLY FACELESS silhouette highlighting ONLY the forehead zone */}
            <path d="M64 166 C70 144 130 144 136 166 Z" fill="#9BB3C4" opacity="0.7" />
            <ellipse cx="100" cy="102" rx="34" ry="42" fill={`url(#${uid}-claySkin)`} />
            {/* Soft warm-gold glowing forehead band — ZERO eyes/nose/mouth */}
            <path d="M72 86 C78 66 122 66 128 86 C114 92 86 92 72 86 Z" fill={`url(#${uid}-gold)`} />
            <path d="M84 76 Q100 72 116 76" stroke="#FFF9E6" strokeWidth="3.5" strokeLinecap="round" fill="none" opacity="0.75" />
          </g>
        );

      case 'chest':
        return (
          <g>
            {/* STRICTLY FACELESS torso silhouette highlighting the chest tranquility glow */}
            <circle cx="100" cy="60" r="20" fill={`url(#${uid}-claySkin)`} opacity="0.75" />
            <path
              d="M54 104 C58 84 142 84 146 104 L140 162 L60 162 Z"
              fill={`url(#${uid}-ocean)`}
            />
            {/* Expanded warm light glow inside chest («ألم نشرح لك صدرك») */}
            <ellipse cx="100" cy="122" rx="28" ry="22" fill="#E8F5EE" opacity="0.9" />
            <ellipse cx="100" cy="122" rx="16" ry="13" fill={`url(#${uid}-leaf)`} opacity="0.65" />
          </g>
        );

      // =======================================================================
      // 5. BIRDS — 100% Faceless Natural 3D Silhouettes
      // =======================================================================
      case 'hoopoe':
        return (
          <g>
            <ellipse cx="100" cy="166" rx="48" ry="8" fill="#8C633B" opacity="0.2" />
            {/* Graceful striped tail & body */}
            <path d="M58 122 L30 144 L44 150 L74 132 Z" fill="#463D36" />
            <ellipse cx="98" cy="112" rx="38" ry="24" transform="rotate(-14 98 112)" fill={`url(#${uid}-sand)`} />
            {/* Iconic black-and-white striped hoopoe wing */}
            <path d="M68 114 C82 96 112 96 122 112 C108 128 80 128 68 114 Z" fill="#3D3630" />
            <path d="M78 110 L110 106" stroke="#F8F3EA" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M80 118 L108 116" stroke="#F8F3EA" strokeWidth="4.5" strokeLinecap="round" />
            {/* Faceless head + long curved beak + iconic fanned crest — ZERO eyes */}
            <circle cx="134" cy="84" r="16" fill={`url(#${uid}-sand)`} />
            <path d="M148 84 Q166 86 174 92 L148 90 Z" fill="#52463C" />
            {/* Fanned hoopoe crest feathers */}
            <g stroke="#B8743B" strokeWidth="5.5" strokeLinecap="round">
              <line x1="126" y1="70" x2="112" y2="48" />
              <line x1="132" y1="68" x2="124" y2="44" />
              <line x1="138" y1="68" x2="138" y2="44" />
              <line x1="143" y1="71" x2="150" y2="50" />
            </g>
            <g fill="#3D3630">
              <circle cx="112" cy="48" r="3" />
              <circle cx="124" cy="44" r="3" />
              <circle cx="138" cy="44" r="3" />
              <circle cx="150" cy="50" r="3" />
            </g>
            {/* Slender legs */}
            <path d="M94 134 L94 162" stroke="#6E5A49" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M108 134 L110 162" stroke="#6E5A49" strokeWidth="4.5" strokeLinecap="round" />
          </g>
        );

      case 'crow':
        return (
          <g>
            <ellipse cx="100" cy="166" rx="50" ry="8" fill="#3B424A" opacity="0.22" />
            {/* Tail */}
            <path d="M62 126 L34 148 L48 154 L76 134 Z" fill="#2F353C" />
            {/* Sleek dark slate 3D body — ZERO eyes */}
            <ellipse cx="100" cy="112" rx="40" ry="26" transform="rotate(-16 100 112)" fill={`url(#${uid}-charcoal)`} />
            <path d="M74 114 C88 96 116 98 124 114 C110 130 84 128 74 114 Z" fill="#2C3238" opacity="0.7" />
            {/* Faceless head & strong beak */}
            <circle cx="134" cy="82" r="17" fill={`url(#${uid}-charcoal)`} />
            <path d="M148 78 L170 84 L148 92 Z" fill="#4E5760" />
            <path d="M84 96 Q104 86 122 92" stroke="#9AA5B1" strokeWidth="3.5" strokeLinecap="round" fill="none" opacity="0.45" />
            {/* Legs */}
            <path d="M94 134 L94 162" stroke="#485058" strokeWidth="5" strokeLinecap="round" />
            <path d="M110 134 L112 162" stroke="#485058" strokeWidth="5" strokeLinecap="round" />
          </g>
        );

      case 'quail':
        return (
          <g>
            <ellipse cx="100" cy="166" rx="46" ry="8" fill="#7D623C" opacity="0.2" />
            {/* Plump rounded quail body — ZERO eyes */}
            <ellipse cx="96" cy="116" rx="42" ry="30" fill={`url(#${uid}-sand)`} />
            <path d="M68 116 C82 98 112 100 118 116 C106 132 78 132 68 116 Z" fill={`url(#${uid}-sandDark)`} opacity="0.6" />
            <circle cx="134" cy="90" r="17" fill={`url(#${uid}-sand)`} />
            {/* Small curved plume & beak */}
            <path d="M138 74 Q146 60 152 64" stroke="#6E5034" strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M148 88 L162 92 L148 97 Z" fill="#7A5A3A" />
            {/* Legs */}
            <path d="M88 142 L88 162" stroke="#8C6744" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M106 142 L106 162" stroke="#8C6744" strokeWidth="4.5" strokeLinecap="round" />
          </g>
        );

      case 'ababil':
        return (
          <g>
            {/* Graceful formation of 3 faceless dark gliding bird silhouettes */}
            <path d="M36 96 Q60 66 86 90 Q108 64 132 94 Q106 86 86 102 Q62 86 36 96 Z" fill={`url(#${uid}-charcoal)`} />
            <path d="M82 64 Q100 42 118 60 Q136 42 154 64 Q134 58 118 70 Q100 58 82 64 Z" fill={`url(#${uid}-slate)`} />
            <path d="M66 132 Q88 108 110 126 Q130 108 152 132 Q130 124 110 138 Q88 124 66 132 Z" fill={`url(#${uid}-charcoal)`} opacity="0.85" />
          </g>
        );

      case 'sky-bird':
        return (
          <g>
            {/* Soft sky clouds */}
            <ellipse cx="64" cy="144" rx="34" ry="14" fill="#DCEAF2" opacity="0.7" />
            <ellipse cx="136" cy="150" rx="30" ry="12" fill="#DCEAF2" opacity="0.65" />
            {/* Peaceful soaring teal bird silhouette — ZERO eyes */}
            <path d="M46 108 C64 96 104 92 138 96 C148 98 158 92 166 96 C156 106 144 110 130 112 C102 118 68 122 46 108 Z" fill={`url(#${uid}-teal)`} />
            {/* Sweeping upper & lower wings */}
            <path d="M86 100 C74 62 96 42 122 66 C116 82 106 94 98 102 Z" fill={`url(#${uid}-tealLight)`} />
            <path d="M98 110 C114 136 138 140 138 118 C126 112 114 110 98 110 Z" fill="#2E6B63" />
          </g>
        );

      case 'soaring-bird':
        return (
          <g>
            {/* Spread wings (صافّات) — symmetric faceless soaring silhouette */}
            <path d="M100 92 C66 48 24 62 28 92 C52 88 76 96 96 108 Z" fill={`url(#${uid}-ocean)`} />
            <path d="M100 92 C134 48 176 62 172 92 C148 88 124 96 104 108 Z" fill={`url(#${uid}-ocean)`} />
            <ellipse cx="100" cy="108" rx="14" ry="26" fill={`url(#${uid}-slate)`} />
            <path d="M92 130 L100 154 L108 130 Z" fill="#395A72" />
            <path d="M100 82 L100 72" stroke="#395A72" strokeWidth="6" strokeLinecap="round" />
          </g>
        );

      // =======================================================================
      // 6. OTHER QURANIC CREATIONS — 100% Faceless 3D Sculptures
      // =======================================================================
      case 'whale':
        return (
          <g>
            {/* Gentle water spout arcs */}
            <path d="M118 62 Q112 42 98 46" stroke="#78A5C2" strokeWidth="4.5" strokeLinecap="round" fill="none" />
            <path d="M122 62 Q128 42 142 46" stroke="#78A5C2" strokeWidth="4.5" strokeLinecap="round" fill="none" />
            {/* Smooth massive 3D whale silhouette — ZERO eyes/mouth */}
            <path
              d="M52 114 C48 80 86 64 128 70 C158 74 170 96 164 118 C156 136 116 142 74 134 C58 130 46 124 36 104 C28 96 20 96 24 108 C28 118 38 124 52 126 Z"
              fill={`url(#${uid}-ocean)`}
            />
            {/* Soft belly curve */}
            <path d="M88 130 Q126 136 154 122" stroke="#DCEAF4" strokeWidth="8" strokeLinecap="round" fill="none" opacity="0.7" />
            {/* Rolling sea wave */}
            <path d="M26 146 Q56 134 86 146 T146 146 T176 146 L176 168 L26 168 Z" fill="#78A5C2" opacity="0.45" />
          </g>
        );

      case 'frog':
        return (
          <g>
            <ellipse cx="100" cy="164" rx="54" ry="9" fill="#3D6B4A" opacity="0.2" />
            {/* Lily pad base */}
            <ellipse cx="100" cy="154" rx="64" ry="14" fill="#82B389" opacity="0.55" />
            {/* Folded jumping hind legs */}
            <ellipse cx="64" cy="134" rx="20" ry="14" transform="rotate(-24 64 134)" fill="#3E784E" />
            <ellipse cx="136" cy="134" rx="20" ry="14" transform="rotate(24 136 134)" fill="#3E784E" />
            {/* Smooth plump green frog body — ZERO eyes/smile */}
            <ellipse cx="100" cy="116" rx="40" ry="30" fill={`url(#${uid}-leaf)`} />
            <ellipse cx="100" cy="128" rx="24" ry="16" fill="#C9E6CA" opacity="0.75" />
            {/* Natural brow domes only (silhouette contour, ZERO pupils/eyes!) */}
            <circle cx="80" cy="88" r="11" fill={`url(#${uid}-leaf)`} />
            <circle cx="120" cy="88" r="11" fill={`url(#${uid}-leaf)`} />
          </g>
        );

      case 'serpent':
        return (
          <g>
            <ellipse cx="100" cy="166" rx="58" ry="9" fill="#5D6B42" opacity="0.2" />
            {/* Graceful S-curved sculpted 3D serpent silhouette — ZERO eyes/tongue/face */}
            <path
              d="M42 150 C36 124 72 118 98 122 C126 126 154 114 146 90 C140 72 110 72 104 58 C100 50 112 44 126 48"
              stroke={`url(#${uid}-oliveLeaf)`}
              strokeWidth="22"
              strokeLinecap="round"
              fill="none"
            />
            {/* Soft 3D dorsal highlight */}
            <path
              d="M46 146 C44 126 76 122 100 126 C124 130 148 118 142 94"
              stroke="#DCECC8"
              strokeWidth="5"
              strokeLinecap="round"
              fill="none"
              opacity="0.5"
            />
          </g>
        );

      case 'sun':
        return (
          <g>
            {/* Soft radiant halo */}
            <circle cx="100" cy="100" r="68" fill="#E3B353" opacity="0.16" />
            {/* Geometric sculpted sun rays */}
            <g stroke={`url(#${uid}-gold)`} strokeWidth="9" strokeLinecap="round">
              <line x1="100" y1="24" x2="100" y2="40" />
              <line x1="100" y1="160" x2="100" y2="176" />
              <line x1="24" y1="100" x2="40" y2="100" />
              <line x1="160" y1="100" x2="176" y2="100" />
              <line x1="46" y1="46" x2="58" y2="58" />
              <line x1="142" y1="142" x2="154" y2="154" />
              <line x1="154" y1="46" x2="142" y2="58" />
              <line x1="58" y1="142" x2="46" y2="154" />
            </g>
            {/* Warm glowing 3D solar sphere — ZERO face */}
            <circle cx="100" cy="100" r="44" fill={`url(#${uid}-gold)`} />
            <path d="M76 80 Q92 66 114 72" stroke="#FFF9E6" strokeWidth="5.5" strokeLinecap="round" fill="none" opacity="0.65" />
          </g>
        );

      case 'moon':
        return (
          <g>
            <circle cx="100" cy="100" r="68" fill="#6F7FA8" opacity="0.12" />
            {/* Sculpted 3D crescent moon — ZERO face */}
            <path
              d="M122 44 C82 48 54 80 58 118 C62 152 96 170 132 156 C104 152 88 128 90 98 C92 72 104 54 122 44 Z"
              fill={`url(#${uid}-moon)`}
            />
            {/* Gentle craters */}
            <circle cx="78" cy="108" r="6" fill="#C2B184" opacity="0.45" />
            <circle cx="88" cy="134" r="4.5" fill="#C2B184" opacity="0.4" />
            <circle cx="86" cy="82" r="4" fill="#C2B184" opacity="0.35" />
          </g>
        );

      case 'mountains':
        return (
          <g>
            {/* Subtle deep earth roots symbolizing «أوتاداً» */}
            <path d="M56 146 L100 176 L144 146 Z" fill="#8C735B" opacity="0.28" />
            {/* Back mountain peak */}
            <path d="M32 146 L76 74 L120 146 Z" fill={`url(#${uid}-slate)`} />
            {/* Main tall 3D peak */}
            <path d="M62 146 L116 48 L170 146 Z" fill={`url(#${uid}-sandDark)`} />
            {/* Snow cap */}
            <path d="M100 76 L116 48 L132 76 L122 70 L116 78 L108 70 Z" fill="#F6F4EF" opacity="0.88" />
            {/* Ground horizon */}
            <rect x="26" y="142" width="148" height="10" rx="5" fill={`url(#${uid}-leaf)`} opacity="0.65" />
          </g>
        );

      case 'sea':
        return (
          <g>
            {/* Calm sea horizon + gentle wooden ship silhouette («وترى الفلك مواخر فيه») */}
            <path d="M74 98 L128 98 L118 116 L84 116 Z" fill={`url(#${uid}-trunk)`} />
            <path d="M100 54 L100 98" stroke="#6E5035" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M102 58 Q126 74 102 92 Z" fill="#F8F2E6" />
            {/* Layered 3D turquoise sea waves */}
            <path d="M24 122 Q54 106 84 122 T144 122 T176 122 L176 162 L24 162 Z" fill={`url(#${uid}-ocean)`} opacity="0.72" />
            <path d="M24 138 Q56 124 88 138 T152 138 T176 138 L176 168 L24 168 Z" fill={`url(#${uid}-teal)`} />
          </g>
        );

      case 'clouds-rain':
        return (
          <g>
            {/* Plump sculpted 3D rain clouds */}
            <g fill={`url(#${uid}-cloud)`}>
              <circle cx="68" cy="84" r="24" />
              <circle cx="102" cy="70" r="30" />
              <circle cx="134" cy="86" r="22" />
              <rect x="64" y="84" width="74" height="24" rx="12" />
            </g>
            {/* Falling gentle 3D rain droplets */}
            <g fill={`url(#${uid}-ocean)`}>
              <path d="M70 122 C70 122 62 136 70 142 C78 136 70 122 70 122 Z" />
              <path d="M100 128 C100 128 92 142 100 148 C108 142 100 128 100 128 Z" />
              <path d="M130 122 C130 122 122 136 130 142 C138 136 130 122 130 122 Z" />
              <path d="M84 146 C84 146 78 156 84 162 C90 156 84 146 84 146 Z" opacity="0.75" />
              <path d="M116 146 C116 146 110 156 116 162 C122 156 116 146 116 146 Z" opacity="0.75" />
            </g>
          </g>
        );

      default:
        return (
          <g>
            <circle cx="100" cy="100" r="50" fill={`url(#${uid}-leaf)`} opacity="0.85" />
            <path d="M76 116 Q100 66 124 116 Q100 104 76 116 Z" fill="#F6F2E8" opacity="0.8" />
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 200 200"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} ${animClass} select-none`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-sand`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E6C28F" />
          <stop offset="55%" stopColor="#CFA068" />
          <stop offset="100%" stopColor="#B07E47" />
        </linearGradient>
        <linearGradient id={`${uid}-sandDark`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#C19159" />
          <stop offset="100%" stopColor="#946838" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#F5D77A" />
          <stop offset="55%" stopColor="#DEB24B" />
          <stop offset="100%" stopColor="#BC8B2E" />
        </linearGradient>
        <linearGradient id={`${uid}-mane`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#B87634" />
          <stop offset="100%" stopColor="#7C4A1D" />
        </linearGradient>
        <linearGradient id={`${uid}-wool`} x1="10%" y1="0%" x2="90%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#F0EAE0" />
          <stop offset="100%" stopColor="#DDD3C5" />
        </linearGradient>
        <linearGradient id={`${uid}-taupe`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#A69583" />
          <stop offset="100%" stopColor="#7A6B5C" />
        </linearGradient>
        <linearGradient id={`${uid}-slate`} x1="10%" y1="0%" x2="90%" y2="100%">
          <stop offset="0%" stopColor="#A4B4C2" />
          <stop offset="55%" stopColor="#7D90A0" />
          <stop offset="100%" stopColor="#5D6F7E" />
        </linearGradient>
        <linearGradient id={`${uid}-slateLight`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#B9C7D4" />
          <stop offset="100%" stopColor="#899BAA" />
        </linearGradient>
        <linearGradient id={`${uid}-caramel`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#D6A574" />
          <stop offset="60%" stopColor="#B98250" />
          <stop offset="100%" stopColor="#946236" />
        </linearGradient>
        <linearGradient id={`${uid}-stone`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#B8B2AA" />
          <stop offset="60%" stopColor="#948E86" />
          <stop offset="100%" stopColor="#736E67" />
        </linearGradient>
        <linearGradient id={`${uid}-chestnut`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#C47E4D" />
          <stop offset="55%" stopColor="#9D5C32" />
          <stop offset="100%" stopColor="#744020" />
        </linearGradient>
        <linearGradient id={`${uid}-wolfGrey`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#A8B1B8" />
          <stop offset="60%" stopColor="#7F8A94" />
          <stop offset="100%" stopColor="#5B656F" />
        </linearGradient>
        <linearGradient id={`${uid}-cocoa`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#B88760" />
          <stop offset="60%" stopColor="#916441" />
          <stop offset="100%" stopColor="#6D482D" />
        </linearGradient>
        <linearGradient id={`${uid}-antBrown`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#A95C3A" />
          <stop offset="60%" stopColor="#844327" />
          <stop offset="100%" stopColor="#5E2D18" />
        </linearGradient>
        <linearGradient id={`${uid}-wing`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#EFF7FC" />
          <stop offset="100%" stopColor="#BCD7E8" />
        </linearGradient>
        <linearGradient id={`${uid}-charcoal`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6D7680" />
          <stop offset="55%" stopColor="#485058" />
          <stop offset="100%" stopColor="#2F353B" />
        </linearGradient>
        <linearGradient id={`${uid}-amberWing`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#EBC680" />
          <stop offset="100%" stopColor="#C18C43" />
        </linearGradient>
        <linearGradient id={`${uid}-leaf`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6EA87B" />
          <stop offset="55%" stopColor="#49835A" />
          <stop offset="100%" stopColor="#316141" />
        </linearGradient>
        <linearGradient id={`${uid}-leafLight`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#9AC89F" />
          <stop offset="100%" stopColor="#64996F" />
        </linearGradient>
        <linearGradient id={`${uid}-oliveLeaf`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#9DB895" />
          <stop offset="100%" stopColor="#668362" />
        </linearGradient>
        <linearGradient id={`${uid}-oliveFruit`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#A9B96A" />
          <stop offset="100%" stopColor="#6E803B" />
        </linearGradient>
        <linearGradient id={`${uid}-oliveDark`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6C5C78" />
          <stop offset="100%" stopColor="#43384D" />
        </linearGradient>
        <linearGradient id={`${uid}-trunk`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#AC8259" />
          <stop offset="100%" stopColor="#775536" />
        </linearGradient>
        <linearGradient id={`${uid}-figPurple`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#94628C" />
          <stop offset="60%" stopColor="#6E4469" />
          <stop offset="100%" stopColor="#4F2E4D" />
        </linearGradient>
        <linearGradient id={`${uid}-grape`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#9D7BB8" />
          <stop offset="55%" stopColor="#745191" />
          <stop offset="100%" stopColor="#52376B" />
        </linearGradient>
        <linearGradient id={`${uid}-ruby`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#DC6E6E" />
          <stop offset="55%" stopColor="#B74A4E" />
          <stop offset="100%" stopColor="#8E3238" />
        </linearGradient>
        <linearGradient id={`${uid}-pumpkin`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#F2A75E" />
          <stop offset="60%" stopColor="#DB843B" />
          <stop offset="100%" stopColor="#B86424" />
        </linearGradient>
        <linearGradient id={`${uid}-claySkin`} x1="10%" y1="0%" x2="90%" y2="100%">
          <stop offset="0%" stopColor="#F2D2B6" />
          <stop offset="60%" stopColor="#DFB38F" />
          <stop offset="100%" stopColor="#C4936E" />
        </linearGradient>
        <linearGradient id={`${uid}-coral`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E6928E" />
          <stop offset="100%" stopColor="#BC6260" />
        </linearGradient>
        <linearGradient id={`${uid}-ocean`} x1="10%" y1="0%" x2="90%" y2="100%">
          <stop offset="0%" stopColor="#78A8C8" />
          <stop offset="55%" stopColor="#4F81A3" />
          <stop offset="100%" stopColor="#355D7B" />
        </linearGradient>
        <linearGradient id={`${uid}-teal`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6BB2A8" />
          <stop offset="60%" stopColor="#468A81" />
          <stop offset="100%" stopColor="#2F665F" />
        </linearGradient>
        <linearGradient id={`${uid}-tealLight`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8FD0C7" />
          <stop offset="100%" stopColor="#569B92" />
        </linearGradient>
        <linearGradient id={`${uid}-moon`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F9ECC8" />
          <stop offset="65%" stopColor="#E2CA8E" />
          <stop offset="100%" stopColor="#C2A562" />
        </linearGradient>
        <linearGradient id={`${uid}-cloud`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#E5EFF6" />
          <stop offset="100%" stopColor="#C8DBE8" />
        </linearGradient>
        <filter id={`${uid}-clay3d`} x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#231D16" floodOpacity="0.14" />
        </filter>
      </defs>
      <g filter={`url(#${uid}-clay3d)`}>{renderArtwork()}</g>
    </svg>
  );
};

/**
 * Faceless 3D-shaded mini icons for the 6 main category tabs (zero face emojis!)
 */
export const CategoryFacelessIcon: React.FC<{
  categoryId: QuranCreatureCategoryId;
  className?: string;
}> = ({ categoryId, className = 'w-6 h-6' }) => {
  const artMap: Record<QuranCreatureCategoryId, string> = {
    animals: 'camel',
    insects: 'bee',
    plants: 'date-palm',
    'human-body': 'heart',
    birds: 'hoopoe',
    'other-creations': 'moon'
  };
  return <Creature3DIllustration artKey={artMap[categoryId]} className={className} />;
};

/**
 * Interactive Faceless Human Body Diagram for «الإنسان وأعضاء الجسم»
 * Strictly ZERO face, ZERO eyes, ZERO nose, ZERO mouth — clean sculpted silhouette
 * with clickable organ points so the child can tap directly on the body part to hear its Ayah!
 */
interface InteractiveHumanBodyMapProps {
  items: QuranCreatureItem[];
  activeItemId?: string | null;
  onSelectOrgan: (item: QuranCreatureItem) => void;
  isLight: boolean;
}

const ORGAN_HOTSPOTS: Array<{
  zoneKey: string;
  label: string;
  cx: number;
  cy: number;
  labelSide: 'left' | 'right';
}> = [
  { zoneKey: 'head', label: 'الرأس', cx: 150, cy: 36, labelSide: 'right' },
  { zoneKey: 'forehead', label: 'الجبهة', cx: 150, cy: 52, labelSide: 'left' },
  { zoneKey: 'eye', label: 'العين', cx: 138, cy: 66, labelSide: 'left' },
  { zoneKey: 'ear', label: 'الأذن', cx: 175, cy: 68, labelSide: 'right' },
  { zoneKey: 'face', label: 'الوجه', cx: 150, cy: 76, labelSide: 'left' },
  { zoneKey: 'tongue', label: 'اللسان', cx: 150, cy: 89, labelSide: 'right' },
  { zoneKey: 'chest', label: 'الصدر', cx: 144, cy: 134, labelSide: 'left' },
  { zoneKey: 'heart', label: 'القلب', cx: 162, cy: 146, labelSide: 'right' },
  { zoneKey: 'skin', label: 'الجلد', cx: 108, cy: 156, labelSide: 'left' },
  { zoneKey: 'hand', label: 'اليد', cx: 210, cy: 186, labelSide: 'right' },
  { zoneKey: 'fingers', label: 'الأصابع', cx: 88, cy: 204, labelSide: 'left' }
];

export const InteractiveHumanBodyMap: React.FC<InteractiveHumanBodyMapProps> = ({
  items,
  activeItemId,
  onSelectOrgan,
  isLight
}) => {
  const uid = useId().replace(/:/g, '');
  const byZone = new Map<string, QuranCreatureItem>();
  for (const item of items) {
    if (item.bodyZoneKey) byZone.set(item.bodyZoneKey, item);
  }

  return (
    <div
      className={`rounded-3xl border p-4 sm:p-5 ${
        isLight
          ? 'bg-[#EEF5FA]/80 border-[#CFE1EE]'
          : 'bg-[#162129]/85 border-[#2A3F4F]'
      }`}
    >
      <div className="text-center mb-3">
        <h3
          className={`text-base sm:text-lg font-extrabold ${
            isLight ? 'text-[#1E3B50]' : 'text-[#DCECF7]'
          }`}
        >
          اضغط على أي عضو في الشكل التوضيحي لتسمع آيته
        </h3>
        <p className={`text-xs mt-0.5 ${isLight ? 'text-[#4C6A7F]' : 'text-[#9BB6C9]'}`}>
          رسم تعليمي مبسّط للجسم بدون ملامح وجه — اضغط على النقاط المضيئة
        </p>
      </div>

      <div className="max-w-[360px] mx-auto">
        <svg
          viewBox="0 0 300 280"
          className="w-full h-auto select-none"
          role="img"
          aria-label="شكل توضيحي تفاعلي لأعضاء جسم الإنسان في القرآن الكريم"
        >
          <defs>
            <linearGradient id={`${uid}-body`} x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor={isLight ? '#DCE9F3' : '#2C4252'} />
              <stop offset="100%" stopColor={isLight ? '#B7D0E2' : '#1E303E'} />
            </linearGradient>
            <linearGradient id={`${uid}-head`} x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor={isLight ? '#EED2B8' : '#7D634F'} />
              <stop offset="100%" stopColor={isLight ? '#D7B08E' : '#5E4838'} />
            </linearGradient>
          </defs>

          {/* Soft ground shadow */}
          <ellipse cx="150" cy="266" rx="68" ry="8" fill="#35698B" opacity="0.16" />

          {/* Completely faceless smooth human silhouette (head + ears contour + neck + torso + arms + hands + upper legs) */}
          <g>
            {/* Outer ear contours only */}
            <ellipse cx="123" cy="68" rx="5" ry="9" fill={`url(#${uid}-head)`} />
            <ellipse cx="177" cy="68" rx="5" ry="9" fill={`url(#${uid}-head)`} />
            {/* Blank smooth faceless head */}
            <ellipse cx="150" cy="66" rx="26" ry="32" fill={`url(#${uid}-head)`} />
            {/* Neck */}
            <rect x="140" y="94" width="20" height="16" rx="6" fill={`url(#${uid}-head)`} />
            {/* Arms + hands silhouette */}
            <path
              d="M116 116 C100 120 92 152 88 192 C86 204 98 208 104 196 L114 148"
              fill={`url(#${uid}-body)`}
            />
            <path
              d="M184 116 C200 120 208 152 212 192 C214 204 202 208 196 196 L186 148"
              fill={`url(#${uid}-body)`}
            />
            {/* Smooth hands */}
            <circle cx="92" cy="198" r="9.5" fill={`url(#${uid}-head)`} />
            <circle cx="208" cy="198" r="9.5" fill={`url(#${uid}-head)`} />
            {/* Torso */}
            <rect x="114" y="108" width="72" height="96" rx="26" fill={`url(#${uid}-body)`} />
            {/* Legs */}
            <rect x="122" y="196" width="22" height="66" rx="11" fill={`url(#${uid}-body)`} />
            <rect x="156" y="196" width="22" height="66" rx="11" fill={`url(#${uid}-body)`} />
            {/* Subtle glowing heart position indicator inside chest */}
            <circle cx="162" cy="146" r="10" fill="#D16B6B" opacity="0.28" />
          </g>

          {/* Interactive Organ Targets & Clean Callout Labels */}
          {ORGAN_HOTSPOTS.map((spot) => {
            const matched = byZone.get(spot.zoneKey);
            if (!matched) return null;
            const isActive = activeItemId === matched.id;
            const labelX = spot.labelSide === 'right' ? 248 : 52;
            const lineEndX = spot.labelSide === 'right' ? 218 : 82;

            return (
              <g
                key={spot.zoneKey}
                onClick={() => onSelectOrgan(matched)}
                className="cursor-pointer group"
                role="button"
                tabIndex={0}
                aria-label={`عضو ${spot.label} في القرآن الكريم`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectOrgan(matched);
                  }
                }}
              >
                {/* Thin guide connector line */}
                <line
                  x1={spot.cx}
                  y1={spot.cy}
                  x2={lineEndX}
                  y2={spot.cy}
                  stroke={isActive ? '#2E6F5E' : isLight ? '#5889A8' : '#78A5C2'}
                  strokeWidth={isActive ? '2' : '1.2'}
                  strokeDasharray="3 3"
                  opacity="0.75"
                />
                {/* Clickable hotspot dot */}
                <circle
                  cx={spot.cx}
                  cy={spot.cy}
                  r={isActive ? '8.5' : '6.5'}
                  fill={isActive ? '#2E6F5E' : '#35698B'}
                  stroke={isLight ? '#FFFFFF' : '#162129'}
                  strokeWidth="2.2"
                />
                {/* Clickable label button */}
                <rect
                  x={labelX - 32}
                  y={spot.cy - 12}
                  width="64"
                  height="24"
                  rx="12"
                  fill={
                    isActive
                      ? '#2E6F5E'
                      : isLight
                      ? '#FFFFFF'
                      : '#1F313E'
                  }
                  stroke={
                    isActive
                      ? '#2E6F5E'
                      : isLight
                      ? '#BFD5E6'
                      : '#365468'
                  }
                  strokeWidth="1.4"
                />
                <text
                  x={labelX}
                  y={spot.cy + 4}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="700"
                  fill={
                    isActive
                      ? '#FFFFFF'
                      : isLight
                      ? '#1E3B50'
                      : '#E2F0FA'
                  }
                >
                  {spot.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
