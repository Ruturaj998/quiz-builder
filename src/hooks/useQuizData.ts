import { fetchQuiz } from "@/client/fetchQuiz";
import type { TFetchQuizParams } from "@/client/fetchQuiz/types";
import { useQuery } from "@tanstack/react-query";

export const useQuizData = (params: TFetchQuizParams, enabled = true) => {
  return useQuery({
    queryKey: ["quiz", params],
    enabled,
    queryFn: async () => await fetchQuiz(params),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });
};
