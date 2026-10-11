import advisorDesk from "@/public/images/landing/advisor-desk.jpg";
import advisorOffice from "@/public/images/landing/advisor-office.jpg";
import advisorStudy from "@/public/images/landing/advisor-study.jpg";
import campusSteps from "@/public/images/landing/campus-steps.jpg";
import studentLaptop from "@/public/images/landing/student-laptop.jpg";
import studentWalk from "@/public/images/landing/student-walk.jpg";

// Free-licence photos from Unsplash, credited in the footer.

/** Hero carousel, in play order. `position` is the object-position used when the 3:2 card crops. */
export const HERO_SLIDES = [
  {
    src: campusSteps,
    alt: "Four students sitting on red campus steps with their laptops",
    position: "50% 62%",
  },
  {
    src: advisorOffice,
    alt: "An advisor at his desk talking a student through his options",
    position: "50% 40%",
  },
  {
    src: advisorDesk,
    alt: "A student at her laptop taking a printed plan from her advisor",
    position: "50% 35%",
  },
  {
    src: studentLaptop,
    alt: "A student checking his modules on a laptop",
    position: "50% 30%",
  },
];

export const STUDENT_PHOTO = {
  src: studentWalk,
  alt: "A smiling student with a backpack and notebooks walking across campus",
  position: "50% 22%",
};

export const ADVISOR_PHOTO = {
  src: advisorStudy,
  alt: "An advisor sitting beside a student, going through her notes with her",
  position: "56% 50%",
};

export const PHOTO_CREDITS = ["Iwaria Inc.", "Vitaly Gariev", "Oluwaseyi Akinlolu", "Ninthgrid", "Kojo Kwarteng"];
