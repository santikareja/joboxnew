import type { Variants, Transition } from 'framer-motion'

// Common spring transition
export const springTransition: Transition = {
    type: 'spring',
    stiffness: 400,
    damping: 30,
}

// Smooth transition for slides/fades
export const smoothTransition: Transition = {
    type: 'tween',
    ease: 'easeInOut',
    duration: 0.2,
}

// Slide In Variants
export const slideIn = {
    left: {
        hidden: { x: -20, opacity: 0 },
        visible: { x: 0, opacity: 1, transition: springTransition },
        exit: { x: -20, opacity: 0, transition: smoothTransition },
    } as Variants,

    right: {
        hidden: { x: 20, opacity: 0 },
        visible: { x: 0, opacity: 1, transition: springTransition },
        exit: { x: 20, opacity: 0, transition: smoothTransition },
    } as Variants,

    top: {
        hidden: { y: -20, opacity: 0 },
        visible: { y: 0, opacity: 1, transition: springTransition },
        exit: { y: -20, opacity: 0, transition: smoothTransition },
    } as Variants,

    bottom: {
        hidden: { y: 20, opacity: 0 },
        visible: { y: 0, opacity: 1, transition: springTransition },
        exit: { y: 20, opacity: 0, transition: smoothTransition },
    } as Variants,
}

// Fade In
export const fadeIn: Variants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: smoothTransition },
    exit: { opacity: 0, transition: smoothTransition },
}

// Scale In
export const scaleIn: Variants = {
    hidden: { scale: 0.95, opacity: 0 },
    visible: { scale: 1, opacity: 1, transition: springTransition },
    exit: { scale: 0.95, opacity: 0, transition: smoothTransition },
}

// Pulse Animation
export const pulse: Variants = {
    initial: { scale: 1 },
    animate: {
        scale: [1, 1.05, 1],
        transition: {
            duration: 0.4,
            ease: 'easeInOut',
        },
    },
}

// Stagger Children
export const staggerContainer: Variants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.05,
            delayChildren: 0.1,
        },
    },
}

export const staggerItem: Variants = {
    hidden: { y: 10, opacity: 0 },
    visible: {
        y: 0,
        opacity: 1,
        transition: springTransition,
    },
}

// Command Palette specific
export const commandPaletteVariants: Variants = {
    hidden: {
        opacity: 0,
        scale: 0.98,
        y: -10,
    },
    visible: {
        opacity: 1,
        scale: 1,
        y: 0,
        transition: {
            type: 'spring',
            stiffness: 500,
            damping: 30,
        },
    },
    exit: {
        opacity: 0,
        scale: 0.98,
        y: -10,
        transition: {
            duration: 0.15,
        },
    },
}

// Panel slide variants
export const panelSlide: Variants = {
    hidden: {
        x: '100%',
        opacity: 0,
    },
    visible: {
        x: 0,
        opacity: 1,
        transition: {
            type: 'spring',
            stiffness: 400,
            damping: 35,
        },
    },
    exit: {
        x: '100%',
        opacity: 0,
        transition: {
            duration: 0.2,
        },
    },
}

// Skeleton shimmer
export const shimmer: Variants = {
    animate: {
        backgroundPosition: ['200% 0', '-200% 0'],
        transition: {
            duration: 1.5,
            repeat: Infinity,
            ease: 'linear',
        },
    },
}
