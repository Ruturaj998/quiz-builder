import { Link } from "@tanstack/react-router"
import { ArrowLeft } from "lucide-react"

const QuizNotFound = ({ custom }: { custom?: boolean }) => {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="font-bold text-xl text-red-400">Not Found!</h1>
      <p>
        {custom ? "Add questions in Custom Quiz before starting a round." : "No questions match these settings. Try a different difficulty, question type, or number of questions."}
      </p>
      <Link to="/" >
        <div className="w-full flex items-center bg-blue-500 text-white py-2 rounded-full hover:bg-blue-600 transition font-semibold justify-center ">
          <ArrowLeft /> Back to builder
        </div>
      </Link>
    </div>
  )
}

export default QuizNotFound