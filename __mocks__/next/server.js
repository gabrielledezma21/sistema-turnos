exports.NextResponse = {
  json(body, init) {
    return {
      status: init && init.status ? init.status : 200,
      json: async () => body,
    };
  },
};

exports.NextRequest = class NextRequest {};
