import { yupResolver } from "@hookform/resolvers/yup";
import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import * as yup from "yup";

import { LoadingButton } from "@/src/components/LoadingButton";
import { UserMessage } from "@/src/components/UserMessage";
import useHttp from "@/src/hooks/useHttp";
import {
  LINK_MESSAGE,
  LINK_PATTERN,
  MAX_MESSAGE_LENGTH,
  MAX_NAME_LENGTH,
} from "@/src/lib/helpers/formSpamShared";

// spam bots almost always include links, so the API refuses them - say so
// here first so a real person can fix their message
const noLinks = (value?: string) => !value || !LINK_PATTERN.test(value);

const ContactFrom: React.FC = () => {
  const schema = yup
    .object()
    .shape({
      firstName: yup
        .string()
        .trim()
        .required("Please enter your first name")
        .max(MAX_NAME_LENGTH, "First name is too long")
        .test("no-links", LINK_MESSAGE, noLinks),
      lastName: yup
        .string()
        .trim()
        .required("Please enter your last name")
        .max(MAX_NAME_LENGTH, "Last name is too long")
        .test("no-links", LINK_MESSAGE, noLinks)
        /* compare first and last name fields */
        .test(
          "match",
          "First and last names can't be the same",
          // eslint-disable-next-line func-names
          function (lastName) {
            // eslint-disable-next-line react/no-this-in-sfc
            return lastName !== this.parent.firstName;
          }
        ),
      email: yup
        .string()
        .lowercase()
        .required("Please enter your email")
        .email("Please check your email address"),

      message: yup
        .string()
        .required("Please enter a message")
        .max(
          MAX_MESSAGE_LENGTH,
          `Please keep your message under ${MAX_MESSAGE_LENGTH} characters`
        )
        .test("no-links", LINK_MESSAGE, noLinks),
      // honeypot field - real users never see or fill this in,
      // so any submission with it populated is almost certainly a bot
      company: yup.string(),
    })
    .required();

  type FormValues = {
    firstName: string;
    lastName: string;
    email: string;
    message: string;
    company: string | undefined;
  };

  // destructure values from useHttp
  const {
    loading,
    message,
    setLoading,
    sendRequest,
    showUserMessage,
    isErrorMessage,
  } = useHttp({
    url: "/api/handleContactSubmission",
    method: "POST",
    withCredentials: false,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitSuccessful },
  } = useForm<FormValues>({
    resolver: yupResolver(schema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      message: "",
      company: "",
    },
  });

  // when the form appeared - the API refuses anything sent faster than a
  // person could type it (bots submit instantly)
  const shownAt = useRef(Date.now());

  const submitForm = async (data: FormValues) => {
    setLoading(true);
    await sendRequest({ ...data, elapsed_ms: Date.now() - shownAt.current });
    return () => {
      setLoading(false);
    };
  };
  useEffect(() => {
    if (!isErrorMessage) {
      reset({
        firstName: "",
        lastName: "",
        email: "",
        message: "",
      });
    }
  }, [reset, isErrorMessage, isSubmitSuccessful]);
  return (
    <form
      // our own messages under each box, not the browser's pop-ups
      noValidate
      className="show-form flex w-full flex-col justify-evenly rounded-md border-2 border-lightGold bg-gradient-to-br from-lightBlack/75 to-black/75 p-5 text-gray-50 "
      onSubmit={handleSubmit(submitForm)}
    >
      {/* honeypot field - hidden from sighted users and skipped by
       screen readers/keyboard tabbing, but visible to naive bots that
       fill in every input */}
      <div className="absolute left-[-9999px] top-[-9999px]" aria-hidden="true">
        <label htmlFor="contact-company">Company</label>
        <input
          type="text"
          id="contact-company"
          tabIndex={-1}
          autoComplete="off"
          {...register("company")}
        />
      </div>
      <h1 className="self-center p-0 md:mb-3 ">Get In Touch</h1>
      {/* Phones: each label above its box, any error under it. Wider
          screens: labels to the left, errors above the boxes. */}
      <div className="mt-2 flex flex-col md:mt-0 md:flex-row md:items-center">
        <label className="mb-1 md:mb-0 md:w-32 md:pt-3" htmlFor="firstName">
          First name *
        </label>

        <div className="flex w-full flex-col md:w-9/12 ">
          <span className="order-last mt-0.5 h-4 md:order-none md:mt-0 md:h-5">
            {errors.firstName && (
              <span role="alert" className="flex text-xs text-red-400 ">
                {errors.firstName.message}
              </span>
            )}
          </span>
          <input
            className="w-full rounded pl-1 text-sm text-black"
            type="text"
            id="firstName"
            autoComplete="given-name"
            {...register("firstName")}
          />
        </div>
      </div>
      <div className="mt-2 flex flex-col md:mt-0 md:flex-row md:items-center">
        <label className="mb-1 md:mb-0 md:w-32 md:pt-3" htmlFor="lastName">
          Last name *
        </label>

        <div className="flex w-full flex-col md:w-9/12 ">
          <span className="order-last mt-0.5 h-4 md:order-none md:mb-0.5 md:mt-0 md:h-5">
            {errors.lastName && (
              <span role="alert" className="mt-0.5 flex text-xs text-red-400 ">
                {errors.lastName.message}
              </span>
            )}
          </span>
          <input
            className="w-full rounded pl-1 text-sm text-black"
            type="text"
            id="lastName"
            autoComplete="family-name"
            {...register("lastName")}
          />
        </div>
      </div>

      <div className="mt-2 flex flex-col md:mt-0 md:flex-row md:items-center">
        <label className="mb-1 md:mb-0 md:w-32 md:pt-3" htmlFor="email">
          Email *
        </label>

        <div className="flex w-full flex-col md:w-9/12">
          <span className="order-last mt-0.5 h-4 md:order-none md:mb-0.5 md:mt-0 md:h-5">
            {errors.email && (
              <span role="alert" className="mt-0.5 flex text-xs text-red-400 ">
                {errors.email.message}
              </span>
            )}
          </span>

          <input
            className="w-full rounded pl-1 text-sm text-black"
            type="email"
            id="email"
            autoComplete="email"
            {...register("email")}
          />
        </div>
      </div>
      <div className="mt-2 flex flex-col md:mt-0 md:flex-row md:items-center">
        <label className="mb-1 md:mb-0 md:w-32 md:pt-1" htmlFor="message">
          Message *
        </label>

        <div className="mb-3 flex w-full flex-col md:w-9/12">
          <span className="order-last mt-0.5 h-4 md:order-none md:mb-0.5 md:mt-0 md:h-5">
            {errors.message && (
              <span role="alert" className="mt-0.5 flex text-xs text-red-400 ">
                {errors.message.message}
              </span>
            )}
          </span>
          <textarea
            className="h-28 w-full text-sm text-black"
            id="message"
            {...register("message", {})}
          />
        </div>
      </div>
      <LoadingButton disabled={false} text="Send Message" loading={loading} />

      {/*
       Show the User message component if there is a message
       */}
      {showUserMessage && (
        <UserMessage
          message={message}
          isError={isErrorMessage}
          showMessage={showUserMessage}
        />
      )}
    </form>
  );
};

export default ContactFrom;
