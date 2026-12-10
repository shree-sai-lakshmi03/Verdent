import * as THREE from "three";

/**
 * Procedural 3D Manor House component:
 * Recreates the grand multi-story European timber-frame Manor from the reference picture:
 * - Cobblestone ground floor with arched stained windows and elevated grand entrance stone steps.
 * - Timbered second storey with oak timber framing, dormer windows, flower boxes and cross-bracing.
 * - Multi-peaked steep A-frame dark slate roofs with ornate carved trim and timber crests.
 * - Side conservatory greenhouse with glass panes and stone base.
 * - Warm brick tall fireplace chimney ascending above the roofline.
 * - Covered front entrance porch with log pillars, lanterns and stepped roof.
 * - Manicured front courtyard with hedges, paved stone walkways, garden beds and water pool fountain.
 */
export function ManorHouse({
  pos,
  mats,
  rot = 0,
  scale = 1.0,
}: {
  pos: [number, number, number];
  mats: any;
  rot?: number;
  scale?: number;
}) {
  return (
    <group position={pos} rotation-y={rot} scale={scale}>
      {/* ------------------------------------------------------------- */}
      {/* 1. COURTYARD & GARDEN GROUNDS                                 */}
      {/* ------------------------------------------------------------- */}
      {/* Elevated Courtyard Stone Terracing */}
      <mesh position={[0, 0.4, 4.5]} receiveShadow>
        <boxGeometry args={[14, 0.8, 10]} />
        <meshStandardMaterial color="#68686d" roughness={0.9} />
      </mesh>
      {/* Flagstone main path up to entrance */}
      <mesh position={[0, 0.82, 6.0]} receiveShadow>
        <boxGeometry args={[3.2, 0.08, 7.0]} />
        <meshStandardMaterial color="#8a8a90" roughness={0.85} />
      </mesh>

      {/* Grand Entrance Stone Stairway (4 stepped tiers) */}
      {[0, 1, 2, 3].map((step) => (
        <mesh key={`stair-${step}`} position={[0, 0.2 + step * 0.25, 3.2 - step * 0.55]} castShadow receiveShadow>
          <boxGeometry args={[3.2 - step * 0.15, 0.25, 0.6]} />
          <meshStandardMaterial color="#787880" roughness={0.9} />
        </mesh>
      ))}

      {/* Courtyard Fountain Pool (Front Right) */}
      <group position={[4.6, 0.6, 6.5]}>
        {/* Stone basin rim */}
        <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.2, 0.5, 3.2]} />
          <meshStandardMaterial color="#5e5e63" roughness={0.9} />
        </mesh>
        {/* Crystal blue water */}
        <mesh position={[0, 0.45, 0]}>
          <boxGeometry args={[2.5, 0.35, 2.5]} />
          <meshStandardMaterial color="#1a6e99" roughness={0.15} transparent opacity={0.88} />
        </mesh>
        {/* Fountain water jet / column */}
        <mesh position={[0, 0.9, 0]}>
          <boxGeometry args={[0.3, 0.8, 0.3]} />
          <meshStandardMaterial color="#389fd6" roughness={0.1} transparent opacity={0.9} />
        </mesh>
      </group>

      {/* Manicured Box Hedges & Flowerbeds (Front Left) */}
      <group position={[-4.5, 0.8, 6.2]}>
        {/* Hedge rows */}
        <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.6, 0.7, 2.4]} />
          <meshStandardMaterial color="#3b6928" roughness={0.85} />
        </mesh>
        {/* Interior floral patch */}
        <mesh position={[0, 0.72, 0]}>
          <boxGeometry args={[2.8, 0.06, 1.8]} />
          <meshStandardMaterial color="#e8c8dc" roughness={0.8} />
        </mesh>
      </group>

      {/* ------------------------------------------------------------- */}
      {/* 2. GROUND FLOOR (HEAVY STONE & COBBLE ARCHITECTURE)            */}
      {/* ------------------------------------------------------------- */}
      {/* Main Stone Base & Walls */}
      <mesh position={[0, 2.2, 0]} material={mats.cobble} castShadow receiveShadow>
        <boxGeometry args={[11.5, 3.2, 8.5]} />
      </mesh>

      {/* Corner Buttresses / Stone Columns */}
      {([[-5.8, -4.3], [5.8, -4.3], [-5.8, 4.3], [5.8, 4.3]] as [number, number][]).map(([x, z], i) => (
        <mesh key={`buttress-${i}`} position={[x, 2.2, z]} material={mats.cobble} castShadow>
          <boxGeometry args={[0.8, 3.6, 0.8]} />
        </mesh>
      ))}

      {/* Arched Ground Floor Windows with Golden Warm Lantern Light */}
      {([[-3.4, 4.3], [3.4, 4.3], [-5.8, 0], [5.8, 0]] as [number, number][]).map(([x, z], i) => (
        <group key={`win1-${i}`} position={[x, 2.4, z]}>
          <mesh material={mats.glass}>
            <boxGeometry args={[x === 0 || Math.abs(z) > 4 ? 1.6 : 0.2, 1.8, Math.abs(x) > 5 ? 1.6 : 0.2]} />
          </mesh>
          <pointLight color="#ffba52" intensity={1.5} distance={5} />
        </group>
      ))}

      {/* ------------------------------------------------------------- */}
      {/* 3. COVERED FRONT ENTRANCE PORCH                               */}
      {/* ------------------------------------------------------------- */}
      <group position={[0, 2.0, 4.6]}>
        {/* Heavy Oak Timber Posts */}
        {([[-1.5, 0.8], [1.5, 0.8]] as [number, number][]).map(([px, pz], i) => (
          <mesh key={`porch-post-${i}`} position={[px, 0.2, pz]} material={mats.log} castShadow>
            <boxGeometry args={[0.45, 2.4, 0.45]} />
          </mesh>
        ))}
        {/* Entrance Doorway Recess */}
        <mesh position={[0, 0.2, -0.3]} material={mats.door} castShadow>
          <boxGeometry args={[1.5, 2.3, 0.3]} />
        </mesh>
        {/* Porch Pediment & Timber Beam */}
        <mesh position={[0, 1.5, 0.4]} material={mats.log} castShadow>
          <boxGeometry args={[3.6, 0.4, 1.6]} />
        </mesh>
        {/* Sloping Porch Gable Roof */}
        <mesh position={[0, 2.0, 0.4]} rotation-x={-0.3} material={mats.roof} castShadow>
          <boxGeometry args={[3.8, 0.28, 2.0]} />
        </mesh>
        {/* Hanging Lantern at Porch */}
        <mesh position={[0, 1.1, 0.7]} material={mats.lanternGlow}>
          <boxGeometry args={[0.25, 0.35, 0.25]} />
        </mesh>
        <pointLight position={[0, 1.1, 0.7]} color="#ffb04f" intensity={2.6} distance={8} />
      </group>

      {/* ------------------------------------------------------------- */}
      {/* 4. UPPER STOREY (TIMBER FRAMING & PLASTER/PLANKS)              */}
      {/* ------------------------------------------------------------- */}
      {/* Main Upper Floor Box (Overhanging the ground stone by 0.4 blocks) */}
      <mesh position={[0, 5.0, 0]} material={mats.plank} castShadow receiveShadow>
        <boxGeometry args={[12.2, 3.0, 9.2]} />
      </mesh>

      {/* Timber Corner Vertical Beams */}
      {([[-6.1, -4.6], [6.1, -4.6], [-6.1, 4.6], [6.1, 4.6]] as [number, number][]).map(([x, z], i) => (
        <mesh key={`timber-corner-${i}`} position={[x, 5.0, z]} material={mats.log} castShadow>
          <boxGeometry args={[0.55, 3.1, 0.55]} />
        </mesh>
      ))}

      {/* Intermediate Timber Wall Framing Ribs */}
      {[-3.0, 0, 3.0].map((x, i) => (
        <mesh key={`rib-front-${i}`} position={[x, 5.0, 4.65]} material={mats.log} castShadow>
          <boxGeometry args={[0.4, 3.0, 0.2]} />
        </mesh>
      ))}

      {/* Upper Floor Windows with Timber Lintels and Planter Flowerboxes */}
      {([[-3.0, 4.65], [0, 4.65], [3.0, 4.65]] as [number, number][]).map(([x, z], i) => (
        <group key={`up-win-${i}`} position={[x, 5.2, z]}>
          {/* Glass Pane */}
          <mesh material={mats.glass}>
            <boxGeometry args={[1.3, 1.6, 0.18]} />
          </mesh>
          {/* Timber flower box beneath */}
          <mesh position={[0, -0.9, 0.2]} material={mats.log} castShadow>
            <boxGeometry args={[1.6, 0.35, 0.45]} />
          </mesh>
          {/* Blossoms / greens in planter box */}
          <mesh position={[0, -0.65, 0.2]}>
            <boxGeometry args={[1.4, 0.25, 0.35]} />
            <meshStandardMaterial color={i % 2 === 0 ? "#e6556e" : "#55b035"} roughness={0.8} />
          </mesh>
          <pointLight color="#ffba52" intensity={1.8} distance={6} />
        </group>
      ))}

      {/* ------------------------------------------------------------- */}
      {/* 5. GOTHIC TUDOR HIGH-PITCHED ROOFS & GABLES                    */}
      {/* ------------------------------------------------------------- */}
      {/* Central High Steep Gable (Defining Feature of the reference) */}
      <group position={[0, 7.8, 0]}>
        {/* Stepped A-Frame Main Ridge */}
        {[0, 1, 2, 3, 4].map((tier) => (
          <mesh key={`main-roof-${tier}`} position={[0, tier * 0.7, 0]} material={mats.roof} castShadow>
            <boxGeometry args={[12.8 - tier * 2.2, 0.7, 9.8]} />
          </mesh>
        ))}
        {/* Carved Peak Crest Finial */}
        <mesh position={[0, 3.6, 0]} material={mats.log} castShadow>
          <boxGeometry args={[0.5, 0.9, 10.0]} />
        </mesh>
      </group>

      {/* Transverse Cross Gable (Facing Front Street) */}
      <group position={[0, 7.5, 2.4]}>
        {[0, 1, 2, 3].map((tier) => (
          <mesh key={`cross-gable-${tier}`} position={[0, tier * 0.75, 0]} material={mats.roof} castShadow>
            <boxGeometry args={[4.2 - tier * 0.9, 0.75, 5.2]} />
          </mesh>
        ))}
        {/* Attic Dormer Window */}
        <mesh position={[0, 0.6, 2.65]} material={mats.glass}>
          <boxGeometry args={[1.2, 1.2, 0.15]} />
        </mesh>
      </group>

      {/* Left Dormer Roof Wing */}
      <group position={[-3.8, 7.2, 1.8]}>
        <mesh position={[0, 0.6, 0]} rotation-z={-0.35} material={mats.roof} castShadow>
          <boxGeometry args={[2.5, 0.6, 3.0]} />
        </mesh>
        <mesh position={[0, 0.2, 1.5]} material={mats.glass}>
          <boxGeometry args={[0.9, 0.9, 0.15]} />
        </mesh>
      </group>

      {/* ------------------------------------------------------------- */}
      {/* 6. RED BRICK CHIMNEY (Warm Fireplace Stack)                   */}
      {/* ------------------------------------------------------------- */}
      <group position={[3.6, 7.6, -1.8]}>
        {/* Main tall brick shaft */}
        <mesh position={[0, 2.2, 0]} castShadow>
          <boxGeometry args={[1.3, 5.8, 1.3]} />
          <meshStandardMaterial color="#943f2d" roughness={0.9} />
        </mesh>
        {/* Stepped chimney cap */}
        <mesh position={[0, 5.2, 0]} castShadow>
          <boxGeometry args={[1.6, 0.35, 1.6]} />
          <meshStandardMaterial color="#6e2d1f" roughness={0.85} />
        </mesh>
        {/* Chimney pots */}
        {([-0.35, 0.35] as number[]).map((cx, idx) => (
          <mesh key={`pot-${idx}`} position={[cx, 5.6, 0]} castShadow>
            <boxGeometry args={[0.4, 0.55, 0.4]} />
            <meshStandardMaterial color="#b8513b" roughness={0.8} />
          </mesh>
        ))}
      </group>

      {/* ------------------------------------------------------------- */}
      {/* 7. SIDE CONSERVATORY / GREENHOUSE (Left Wing)                 */}
      {/* ------------------------------------------------------------- */}
      <group position={[-7.4, 1.8, 0.8]}>
        {/* Stone foundation */}
        <mesh position={[0, 0.4, 0]} material={mats.cobble} castShadow receiveShadow>
          <boxGeometry args={[3.2, 0.8, 4.4]} />
        </mesh>
        {/* Glass walls */}
        <mesh position={[0, 1.6, 0]} material={mats.glass} castShadow>
          <boxGeometry args={[3.0, 1.8, 4.2]} />
        </mesh>
        {/* Corner framing posts */}
        {([[-1.5, -2.1], [1.5, -2.1], [-1.5, 2.1], [1.5, 2.1]] as [number, number][]).map(([x, z], i) => (
          <mesh key={`greenhouse-post-${i}`} position={[x, 1.6, z]} material={mats.log} castShadow>
            <boxGeometry args={[0.25, 1.8, 0.25]} />
          </mesh>
        ))}
        {/* Sloping glass greenhouse roof */}
        <mesh position={[0, 2.8, 0]} rotation-z={-0.35} material={mats.glass} castShadow>
          <boxGeometry args={[3.4, 0.15, 4.4]} />
        </mesh>
        {/* Greenhouse interior potted plants */}
        <mesh position={[0, 1.1, 0]}>
          <boxGeometry args={[2.0, 0.5, 3.2]} />
          <meshStandardMaterial color="#42872e" roughness={0.9} />
        </mesh>
      </group>
    </group>
  );
}
