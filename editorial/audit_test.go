package main

import (
	"encoding/json"
	"fmt"
	"os"
	"slices"
	"strings"
	"testing"

	validator "mement0rq.example/editorial/generated"
)

func TestIndependentLiterals(t *testing.T) {
	raw, err := os.ReadFile("testdata/eligibility.json")
	if err != nil {
		t.Fatal(err)
	}
	var cases []struct {
		Name  string
		Input any
		Want  bool
	}
	if err := json.Unmarshal(raw, &cases); err != nil {
		t.Fatal(err)
	}
	for _, test := range cases {
		t.Run(test.Name, func(t *testing.T) {
			if got := validator.Validate(test.Input); got != test.Want {
				t.Fatalf("eligible = %v; want %v", got, test.Want)
			}
		})
	}
}

func TestActualSiteEditorialOrder(t *testing.T) {
	f, err := os.Open("../src/react-app/site-model.json")
	if err != nil {
		t.Fatal(err)
	}
	defer f.Close()
	got, err := eligibleIDs(f)
	if err != nil {
		t.Fatal(err)
	}
	want := []string{"AiRecon", "GettingStarted"}
	if !slices.Equal(got, want) {
		t.Fatalf("eligible article IDs = %v; want %v", got, want)
	}
}

func TestSerializedDecisionFactsRequireExactNames(t *testing.T) {
	const metadata = `"status":"published","page":"Article","editoriallyReviewed":true`
	for _, test := range []struct {
		name   string
		parent string
		facts  string
		want   []string
	}{
		{"canonical facts", `"parent":"Blog"`, metadata, []string{"Article"}},
		{"later alias cannot change article id", `"parent":"Blog"`, metadata + `,"ID":"Wrong"`, []string{"Article"}},
		{"wrong review key only", `"parent":"Blog"`, `"status":"published","page":"Article","EditoriallyReviewed":true`, nil},
		{"wrong status key only", `"parent":"Blog"`, `"Status":"published","page":"Article","editoriallyReviewed":true`, nil},
		{"wrong page key only", `"parent":"Blog"`, `"status":"published","Page":"Article","editoriallyReviewed":true`, nil},
		{"wrong parent key only", `"Parent":"Blog"`, metadata, nil},
		{"later alias cannot grant review", `"parent":"Blog"`, `"status":"published","page":"Article","editoriallyReviewed":false,"EditoriallyReviewed":true`, nil},
		{"later aliases cannot override canonical facts", `"parent":"Blog","Parent":"Other"`, metadata + `,"Page":"Other","Status":"draft","EditoriallyReviewed":false`, []string{"Article"}},
		{"string review is not a boolean", `"parent":"Blog"`, `"status":"published","page":"Article","editoriallyReviewed":"true"`, nil},
	} {
		t.Run(test.name, func(t *testing.T) {
			raw := fmt.Sprintf(`{"pages":{"Article":{%s,"title":"Unrelated"}},"articles":[{"id":"Article",%s}]}`, test.parent, test.facts)
			got, err := eligibleIDs(strings.NewReader(raw))
			if err != nil {
				t.Fatal(err)
			}
			if !slices.Equal(got, test.want) {
				t.Fatalf("eligible article IDs = %v; want %v", got, test.want)
			}
		})
	}
}

func TestSerializedModelSectionsAndArticleIDRequireExactNames(t *testing.T) {
	const pages = `{"Article":{"parent":"Blog"}}`
	const article = `,"status":"published","page":"Article","editoriallyReviewed":true}`
	for _, test := range []struct {
		name string
		raw  string
	}{
		{"wrong pages key", `{"Pages":` + pages + `,"articles":[]}`},
		{"wrong articles key", `{"pages":` + pages + `,"Articles":[]}`},
		{"wrong id key", `{"pages":` + pages + `,"articles":[{"ID":"Article"` + article + `]}`},
	} {
		t.Run(test.name, func(t *testing.T) {
			if ids, err := eligibleIDs(strings.NewReader(test.raw)); err == nil {
				t.Fatalf("malformed model accepted with eligible IDs %v", ids)
			}
		})
	}
}
