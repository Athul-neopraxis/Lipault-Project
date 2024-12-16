import PageManager from "../theme/page-manager";

export default class ProductConfigurator extends PageManager {
  constructor(context) {
    super(context);
    console.log("context", context);
    this.accesstoken = context.credential;
  }

  onReady() {
    this.getVariants();
  }

  getVariants() {
    console.log("Access token:", this.accesstoken);

    fetch("/graphql", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.accesstoken}`,
      },
      body: JSON.stringify({
        query: `
            query {
                site {
                    featuredProducts {
                        edges {
                            node {
                                name
                                options {
                                    edges {
                                        node {
                                            displayName
                                            values {
                                                edges {
                                                    node {
                                                        label
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                                variants {
                                    edges {
                                        node {
                                            defaultImage {
                                                urlOriginal
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            `,
      }),
    })
      .then((response) => response.json())
      .then((data) => {
        const variants = data.data.site.featuredProducts.edges.map((edge) => {
          const colors = edge.node.options.edges
            .filter((optionEdge) => optionEdge.node.displayName === "Color")
            .flatMap((optionEdge) =>
              optionEdge.node.values.edges.map(
                (valueEdge) => valueEdge.node.label
              )
            );

          const images = edge.node.variants.edges.map((variantEdge, index) => ({
            color: colors[index]?.toLowerCase(), // Match by index (check if order is guaranteed)
            imageUrl: variantEdge.node.defaultImage?.urlOriginal,
          }));

          return {
            name: edge.node.name,
            colors,
            images,
          };
        });

        console.log("Color Variants:", variants);

        variants.forEach((variant) => {
          const cardBody = document.querySelector(
            `.card-body[data-product-name="${variant.name}"]`
          );
          if (cardBody) {
            const colorContainer = cardBody.querySelector(
              ".color-swatches-container"
            );
            if (colorContainer) {
              colorContainer.innerHTML = ""; // Clear placeholder swatches

              variant.colors.forEach((color, index) => {
                const swatch = document.createElement("span");
                swatch.classList.add("color-swatch");
                swatch.style.backgroundColor = color.toLowerCase();
                swatch.title = color;
                swatch.setAttribute("data-color-name", color);
                swatch.setAttribute("data-index", index); // Index for mapping images
                colorContainer.appendChild(swatch);
              });
            }
            console.log("variantImage>>>>", variant.images);
            console.log("variantProductName>>>>", variant.name);
          }
        });
        // Event listener for color swatches
        const swatches = document.querySelectorAll(".color-swatch");
        swatches.forEach((swatch) => {
          swatch.addEventListener("click", function () {
            // Remove active class from all swatches
            swatches.forEach((s) => s.classList.remove("active"));

            // Add active class to the clicked swatch
            this.classList.add("active");

            const productName =
              this.closest(".card-body").getAttribute("data-product-name");
            const colorName =
              this.getAttribute("data-color-name").toLowerCase();

            const variant = variants.find((v) => v.name === productName);

            if (variant) {
              const correspondingImage = variant.images.find(
                (image) => image.color === colorName
              )?.imageUrl;

              console.log("Corresponding Image URL:", correspondingImage);

              const cardBody = this.closest(".card-body");
              const featuredCardContainer = cardBody.closest(
                ".featured-card-container"
              );
              const imageContainer =
                featuredCardContainer.querySelector(".image-container");

              if (imageContainer && correspondingImage) {
                const imageElement = imageContainer.querySelector(
                  ".card-img-container img"
                );

                if (imageElement) {
                  imageElement.src = correspondingImage;
                } else {
                  const newImageElement = document.createElement("img");
                  newImageElement.src = correspondingImage;
                  newImageElement.alt = `${variant.name} - ${colorName}`;
                  imageContainer.appendChild(newImageElement);
                }
              }
            }
          });
        });
      })
      .catch((error) => {
        console.error("Error fetching variants:", error);
      });
  }
}
