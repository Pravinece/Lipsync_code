import React from 'react'

function Room({model}) {
  return (
        <group
        ref={group}
        position={ROOM_POSITION}
        rotation={ROOM_ROTATION}
        scale={ROOM_SCALE}
      >
        <RigidBody type="fixed" colliders="trimesh">
          <primitive object={scene} />
        </RigidBody>
      </group>


  )
}

export default Room