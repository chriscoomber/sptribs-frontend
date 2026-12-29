#!/bin/sh
# Fails while any wording is still waiting for approval, and lists where it is.
#
# Mark new or changed wording by adding STRING_PLACEHOLDER to the English and Welsh text, for example
# "STRING_PLACEHOLDER Sign in". Remove the marker once the wording has been approved.

git grep --untracked --line-number STRING_PLACEHOLDER -- src/main
case $? in
  0)
    echo
    echo "The wording above has not been approved yet. Remove STRING_PLACEHOLDER once it has."
    exit 1
    ;;
  1) echo "All wording has been approved." ;;
  *) exit 2 ;; # git itself failed
esac
