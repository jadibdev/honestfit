"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

export default function AuthErrorPage() {
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    useEffect(() => {
        // Check both search params and hash for errors
        const params = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(window.location.hash.substring(1));

        const description =
            params.get("error_description") ||
            hashParams.get("error_description") ||
            params.get("error") ||
            hashParams.get("error");

        if (description) {
            setTimeout(() => setErrorMsg(decodeURIComponent(description).replace(/\+/g, " ")), 0);
        }
    }, []);

    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12 sm:px-6 lg:px-8">
            <Card className="w-full max-w-md">
                <CardHeader className="space-y-1 text-center">
                    <CardTitle className="text-2xl font-bold text-red-600">
                        Authentication Error
                    </CardTitle>
                    <CardDescription className="text-gray-500">
                        {errorMsg ||
                            "There was an error verifying your email. The link may have expired or is invalid."}
                    </CardDescription>
                </CardHeader>
                <CardFooter className="flex justify-center">
                    <Link href="/login" className="w-full">
                        <Button className="w-full">Back to Login</Button>
                    </Link>
                </CardFooter>
            </Card>
        </div>
    );
}
